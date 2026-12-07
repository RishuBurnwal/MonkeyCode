package usecase

import (
	"context"
	"fmt"
	"log/slog"
	"net/url"
	"strings"
	"time"
	"unicode"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/db/notifychannel"
	"github.com/chaitin/MonkeyCode/backend/db/user"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/pkg/kbqa"
	"github.com/chaitin/MonkeyCode/backend/pkg/msgpush"
)

const (
	wechatMPScenePrefix     = "mcai:"
	wechatMPBindScenePrefix = "wechat_mp_bind:"
	wechatMPBindSceneTTL    = 5 * time.Minute
)

type WechatMPUsecaseImpl struct {
	db           *db.Client
	wechatClient *msgpush.WechatClient
	redis        *redis.Client
	config       *config.Config
	logger       *slog.Logger
	kb           *kbqa.Client
}

func NewWechatMPUsecase(i *do.Injector) (domain.WechatMPUsecase, error) {
	cfg := do.MustInvoke[*config.Config](i)
	logger := do.MustInvoke[*slog.Logger](i).With("module", "wechat_mp.usecase")

	var kb *kbqa.Client
	if qa := cfg.Wechat.MP.QA; qa.Enabled && qa.BaseURL != "" && qa.APIKey != "" {
		kb = kbqa.NewClient(qa.BaseURL, qa.APIKey, qa.Model)
		logger.Info("wechat mp qa: enabled", "base_url", qa.BaseURL, "model", qa.Model)
	} else {
		logger.Warn("wechat mp qa: disabled, text messages reply with fixed text",
			"enabled", cfg.Wechat.MP.QA.Enabled,
			"base_url_set", cfg.Wechat.MP.QA.BaseURL != "",
			"api_key_set", cfg.Wechat.MP.QA.APIKey != "")
	}

	return &WechatMPUsecaseImpl{
		db:           do.MustInvoke[*db.Client](i),
		wechatClient: do.MustInvoke[*msgpush.WechatClient](i),
		redis:        do.MustInvoke[*redis.Client](i),
		config:       cfg,
		logger:       logger,
		kb:           kb,
	}, nil
}

func (u *WechatMPUsecaseImpl) CreateBindQRCode(ctx context.Context, userID uuid.UUID) (*domain.BindQRCodeResp, error) {
	sceneID := uuid.NewString()
	scene := wechatMPScenePrefix + sceneID

	redisKey := wechatMPBindScenePrefix + sceneID
	if err := u.redis.Set(ctx, redisKey, userID.String(), wechatMPBindSceneTTL).Err(); err != nil {
		return nil, fmt.Errorf("failed to set bind scene in redis: %w", err)
	}

	expireSeconds := int(wechatMPBindSceneTTL.Seconds())
	qrResp, err := u.wechatClient.CreateQRCode(ctx, scene, expireSeconds)
	if err != nil {
		u.redis.Del(ctx, redisKey)
		return nil, fmt.Errorf("failed to create qrcode: %w", err)
	}

	return &domain.BindQRCodeResp{
		QRCodeURL: fmt.Sprintf("https://mp.weixin.qq.com/cgi-bin/showqrcode?ticket=%s", url.QueryEscape(qrResp.Ticket)),
		Ticket:    qrResp.Ticket,
		ExpireSec: qrResp.ExpireSeconds,
	}, nil
}

func (u *WechatMPUsecaseImpl) Unbind(ctx context.Context, userID uuid.UUID) error {
	n, err := u.db.NotifyChannel.Update().
		Where(
			notifychannel.OwnerIDEQ(userID),
			notifychannel.KindEQ(consts.NotifyChannelWechatMP),
			notifychannel.EnabledEQ(true),
		).
		SetEnabled(false).
		Save(ctx)
	if err != nil {
		return fmt.Errorf("failed to unbind: %w", err)
	}
	if n == 0 {
		return errcode.ErrWechatMPNotBound
	}
	return nil
}

func (u *WechatMPUsecaseImpl) HandleBindEvent(ctx context.Context, scene, mpOpenID string) (string, error) {
	if scene == "" {
		return "", nil
	}

	sceneID := strings.TrimPrefix(scene, wechatMPScenePrefix)
	if sceneID == scene {
		return "", nil
	}

	redisKey := wechatMPBindScenePrefix + sceneID
	userIDStr, err := u.redis.Get(ctx, redisKey).Result()
	if err == redis.Nil {
		u.logger.InfoContext(ctx, "wechat mp bind: scene expired or not found", "scene", scene, "openid", mpOpenID)
		return "The QR code has expired, please request a new one.", nil
	}
	if err != nil {
		return "", fmt.Errorf("failed to get bind scene from redis: %w", err)
	}

	userID, err := uuid.Parse(userIDStr)
	if err != nil {
		return "", fmt.Errorf("invalid user_id in bind scene: %w", err)
	}

	logger := u.logger.With("user_id", userID, "openid", mpOpenID)

	var unionID string
	userInfo, err := u.wechatClient.GetMPUserInfo(ctx, mpOpenID)
	if err != nil {
		logger.WarnContext(ctx, "wechat mp bind: get user info failed, proceeding without unionid", "error", err)
	} else {
		unionID = userInfo.UnionID
	}

	now := time.Now()
	metadata := map[string]string{
		"union_id":      unionID,
		"last_bound_at": now.Format(time.RFC3339),
	}

	existing, err := u.db.NotifyChannel.Query().
		Where(
			notifychannel.OwnerIDEQ(userID),
			notifychannel.KindEQ(consts.NotifyChannelWechatMP),
		).
		First(ctx)

	if err != nil && !db.IsNotFound(err) {
		return "", fmt.Errorf("failed to query notify channel: %w", err)
	}

	if existing != nil {
		_, err := existing.Update().
			SetTargetID(mpOpenID).
			SetMetadata(metadata).
			SetEnabled(true).
			Save(ctx)
		if err != nil {
			return "", fmt.Errorf("failed to update notify channel: %w", err)
		}
	} else {
		_, err := u.db.NotifyChannel.Create().
			SetOwnerID(userID).
			SetOwnerType(consts.NotifyOwnerUser).
			SetName("WeChat official account").
			SetKind(consts.NotifyChannelWechatMP).
			SetWebhookURL("").
			SetTargetID(mpOpenID).
			SetMetadata(metadata).
			SetEnabled(true).
			Save(ctx)
		if err != nil {
			if !db.IsConstraintError(err) {
				return "", fmt.Errorf("failed to create notify channel: %w", err)
			}
			winner, qerr := u.db.NotifyChannel.Query().
				Where(
					notifychannel.OwnerIDEQ(userID),
					notifychannel.KindEQ(consts.NotifyChannelWechatMP),
				).
				First(ctx)
			if qerr != nil {
				return "", fmt.Errorf("failed to re-query after constraint conflict: %w", qerr)
			}
			_, err := winner.Update().
				SetTargetID(mpOpenID).
				SetMetadata(metadata).
				SetEnabled(true).
				Save(ctx)
			if err != nil {
				return "", fmt.Errorf("failed to update after constraint conflict: %w", err)
			}
		}
	}

	u.redis.Del(ctx, redisKey)

	logger.InfoContext(ctx, "wechat mp bind: success", "union_id", unionID)

	userName := ""
	if usr, err := u.db.User.Query().Where(user.IDEQ(userID)).Only(ctx); err != nil {
		logger.WarnContext(ctx, "wechat mp bind: query user name failed", "error", err)
	} else {
		userName = usr.Name
	}

	if u.config.Wechat.MP.MirrorMode {
		bindMsg := &msgpush.TemplateMessage{
			ToUser: mpOpenID,
			Data: map[string]msgpush.TemplateMessageData{
				"thing2": {Value: "Binding successful"},
				"thing5": {Value: "You have successfully bound MonkeyCode notifications and will receive task progress updates."},
				"time3":  {Value: time.Now().Format("2006-01-02 15:04:05")},
			},
		}
		if err := u.wechatClient.SendTemplateMessage(ctx, bindMsg); err != nil {
			logger.WarnContext(ctx, "wechat mp bind: send confirmation failed", "error", err)
		}
	}

	return fmt.Sprintf("Bound MonkeyCode account \"%s\". You will receive task notifications here", userName), nil
}

func (u *WechatMPUsecaseImpl) HandleUnsubscribe(ctx context.Context, mpOpenID string) error {
	now := time.Now()

	channels, err := u.db.NotifyChannel.Query().
		Where(
			notifychannel.TargetIDEQ(mpOpenID),
			notifychannel.KindEQ(consts.NotifyChannelWechatMP),
		).
		All(ctx)
	if err != nil {
		return fmt.Errorf("failed to query channels: %w", err)
	}
	if len(channels) == 0 {
		u.logger.WarnContext(ctx, "wechat mp unbind: no binding found", "openid", mpOpenID)
		return nil
	}

	for _, ch := range channels {
		meta := ch.Metadata
		if meta == nil {
			meta = map[string]string{}
		}
		meta["last_unsubscribed_at"] = now.Format(time.RFC3339)
		if _, err := ch.Update().
			SetEnabled(false).
			SetMetadata(meta).
			Save(ctx); err != nil {
			return fmt.Errorf("failed to disable channel %s: %w", ch.ID, err)
		}
	}
	return nil
}

const (
	wechatMPQAMsgDedupTTL = 3 * time.Minute
	wechatMPQASyncWait = 3800 * time.Millisecond
	wechatMPAnswerMaxRunes = 600
	wechatMPQARatePerMin = 10
)

func (u *WechatMPUsecaseImpl) HandleTextMessage(ctx context.Context, msgID int64, mpOpenID, content string) (string, error) {
	if !u.config.Wechat.MP.QA.Enabled || u.kb == nil {
		return "Message received", nil
	}
	content = strings.TrimSpace(content)
	if content == "" {
		return "Message received", nil
	}

	dedupKey := fmt.Sprintf("wechat:mp:qa:msg:%d", msgID)
	first, err := u.redis.SetNX(ctx, dedupKey, "1", wechatMPQAMsgDedupTTL).Result()
	if err != nil {
		u.logger.WarnContext(ctx, "wechat mp qa: dedup setnx failed, proceeding", "error", err)
	} else if !first {
		return "", nil
	}

	rlKey := fmt.Sprintf("wechat:mp:qa:rl:%s", mpOpenID)
	cnt, err := u.redis.Incr(ctx, rlKey).Result()
	if err != nil {
		u.logger.WarnContext(ctx, "wechat mp qa: rate limit incr failed, proceeding", "error", err)
	} else {
		if cnt == 1 {
			u.redis.Expire(ctx, rlKey, time.Minute)
		}
		if cnt > wechatMPQARatePerMin {
			u.logger.InfoContext(ctx, "wechat mp qa: rate limited", "openid", mpOpenID, "count", cnt)
			return "You are sending messages too frequently. Please wait a moment and ask again.", nil
		}
	}

	logger := u.logger.With("openid", mpOpenID, "msg_id", msgID)

	resultCh := make(chan string, 1)
	go func() {
		bg, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()
		ans, err := u.kb.Ask(bg, content)
		if err != nil {
			logger.ErrorContext(bg, "wechat mp qa: ask failed", "error", err)
			ans = "Sorry, I could not find an answer. Please ask me again later."
		}
		resultCh <- truncateRunes(ans, wechatMPAnswerMaxRunes)
	}()

	select {
	case ans := <-resultCh:
		return ans, nil
	case <-time.After(wechatMPQASyncWait):
		go func() {
			ans := <-resultCh
			bg, cancel := context.WithTimeout(context.Background(), 15*time.Second)
			defer cancel()
			if err := u.wechatClient.SendCustomTextMessage(bg, mpOpenID, ans); err != nil {
				logger.ErrorContext(bg, "wechat mp qa: push answer via custom message failed", "error", err)
			}
		}()
		return "Looking this up in the MonkeyCode knowledge base. I will reply shortly.", nil
	}
}

func truncateRunes(s string, max int) string {
	r := []rune(s)
	if len(r) <= max {
		return s
	}
	cut := max
	if !unicode.IsSpace(r[cut]) && !unicode.IsSpace(r[cut-1]) {
		for i := cut - 1; i > 0 && i > cut-200; i-- {
			if unicode.IsSpace(r[i]) {
				cut = i
				break
			}
		}
	}
	return strings.TrimRight(string(r[:cut]), " \t\n") + "…"
}

func ExtractScene(eventKey string, isSubscribe bool) string {
	if isSubscribe {
		return strings.TrimPrefix(eventKey, "qrscene_")
	}
	return eventKey
}
