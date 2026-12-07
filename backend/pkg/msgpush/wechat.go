package msgpush

import (
	"context"
	"crypto/sha1"
	"crypto/subtle"
	"encoding/hex"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"sort"
	"strings"
	"time"

	"github.com/redis/go-redis/v9"
	"golang.org/x/sync/singleflight"

	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/pkg/request"
)

//
//
const (
	accessTokenKeyPrefix      = "wechat:mp:access_token:"
	accessTokenLockSuffix     = ":lock"
	accessTokenLockTTL        = 10 * time.Second
	accessTokenLockRetryEvery = 200 * time.Millisecond
	accessTokenLockMaxWait    = 5 * time.Second
	accessTokenSafetyMargin   = 300
)

type WechatClient struct {
	cfg    *config.Config
	logger *slog.Logger

	redis        *redis.Client
	refreshGroup singleflight.Group

	wechatClient *request.Client

	msgCrypt *MsgCrypt
}

//
func NewWechatClient(cfg *config.Config, logger *slog.Logger, rdb *redis.Client) *WechatClient {
	client := &WechatClient{
		cfg:          cfg,
		logger:       logger.With("module", "wechat_mp.client"),
		redis:        rdb,
		wechatClient: request.NewClient("https", "api.weixin.qq.com", 30*time.Second),
	}

	if cfg.Wechat.MP.EncodingAESKey != "" {
		mc, err := NewMsgCrypt(cfg.Wechat.MP.Token, cfg.Wechat.MP.EncodingAESKey, cfg.Wechat.MP.AppID)
		if err != nil {
			client.logger.Error("wechat mp client: init MsgCrypt failed, falling back to plain mode", "error", err)
		} else {
			client.msgCrypt = mc
			client.logger.Info("wechat mp client: MsgCrypt enabled (safe mode)")
		}
	}

	return client
}

type AccessTokenResp struct {
	AccessToken string `json:"access_token"`
	ExpiresIn   int    `json:"expires_in"`
	ErrCode     int    `json:"errcode"`
	ErrMsg      string `json:"errmsg"`
}

func (c *WechatClient) tokenKey() string {
	return accessTokenKeyPrefix + c.cfg.Wechat.MP.AppID
}

func (c *WechatClient) tokenLockKey() string {
	return c.tokenKey() + accessTokenLockSuffix
}

//
func (c *WechatClient) GetAccessToken(ctx context.Context) (string, error) {
	if token, err := c.redis.Get(ctx, c.tokenKey()).Result(); err == nil && token != "" {
		return token, nil
	} else if err != nil && !errors.Is(err, redis.Nil) {
		c.logger.WarnContext(ctx, "wechat mp token: cache read failed, will refresh", "error", err)
	}

	v, err, _ := c.refreshGroup.Do(c.tokenKey(), func() (any, error) {
		return c.refreshAccessToken(ctx)
	})
	if err != nil {
		return "", err
	}
	return v.(string), nil
}

func (c *WechatClient) refreshAccessToken(ctx context.Context) (string, error) {
	lockKey := c.tokenLockKey()
	tokenKey := c.tokenKey()
	lockValue := fmt.Sprintf("%d", time.Now().UnixNano())

	deadline := time.Now().Add(accessTokenLockMaxWait)
	for {
		ok, err := c.redis.SetNX(ctx, lockKey, lockValue, accessTokenLockTTL).Result()
		if err != nil {
			c.logger.WarnContext(ctx, "wechat mp token: lock SETNX failed, calling /token directly", "error", err)
			return c.fetchAndStoreToken(ctx)
		}
		if ok {
			defer c.releaseLock(ctx, lockKey, lockValue)
			if token, err := c.redis.Get(ctx, tokenKey).Result(); err == nil && token != "" {
				return token, nil
			}
			return c.fetchAndStoreToken(ctx)
		}

		if time.Now().After(deadline) {
			c.logger.WarnContext(ctx, "wechat mp token: lock wait timeout, attempting direct fetch", "lock_key", lockKey)
			return c.fetchAndStoreToken(ctx)
		}
		select {
		case <-ctx.Done():
			return "", ctx.Err()
		case <-time.After(accessTokenLockRetryEvery):
		}
		if token, err := c.redis.Get(ctx, tokenKey).Result(); err == nil && token != "" {
			return token, nil
		}
	}
}

func (c *WechatClient) fetchAndStoreToken(ctx context.Context) (string, error) {
	resp, err := request.Get[AccessTokenResp](c.wechatClient, ctx, "/cgi-bin/token", request.WithQuery(
		request.Query{
			"grant_type": "client_credential",
			"appid":      c.cfg.Wechat.MP.AppID,
			"secret":     c.cfg.Wechat.MP.AppSecret,
		},
	))
	if err != nil {
		c.logger.ErrorContext(ctx, "wechat mp token: refresh failed", "error", err)
		return "", fmt.Errorf("failed to get wechat access_token: %w", err)
	}
	if resp.ErrCode != 0 {
		c.logger.ErrorContext(ctx, "wechat mp token: api returned error", "errcode", resp.ErrCode, "errmsg", resp.ErrMsg)
		return "", fmt.Errorf("wechat error: %d - %s", resp.ErrCode, resp.ErrMsg)
	}

	ttl := time.Duration(resp.ExpiresIn-accessTokenSafetyMargin) * time.Second
	if ttl <= 0 {
		ttl = time.Duration(resp.ExpiresIn) * time.Second
	}
	if err := c.redis.Set(ctx, c.tokenKey(), resp.AccessToken, ttl).Err(); err != nil {
		c.logger.WarnContext(ctx, "wechat mp token: redis write failed", "error", err)
	}
	c.logger.InfoContext(ctx, "wechat mp token: refreshed", "expires_in", resp.ExpiresIn)
	return resp.AccessToken, nil
}

func (c *WechatClient) releaseLock(ctx context.Context, lockKey, lockValue string) {
	const script = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`
	if err := c.redis.Eval(ctx, script, []string{lockKey}, lockValue).Err(); err != nil && !errors.Is(err, redis.Nil) {
		c.logger.WarnContext(ctx, "wechat mp token: lock release failed", "error", err)
	}
}

func (c *WechatClient) ClearAccessToken() {
	if err := c.redis.Del(context.Background(), c.tokenKey()).Err(); err != nil {
		c.logger.Warn("wechat mp token: clear failed", "error", err)
	}
}

func (c *WechatClient) VerifySignature(signature, timestamp, nonce string) bool {
	token := c.cfg.Wechat.MP.Token
	if token == "" {
		c.logger.Warn("wechat mp callback: token not configured")
		return false
	}

	params := []string{token, timestamp, nonce}
	sort.Strings(params)

	str := strings.Join(params, "")
	hash := sha1.New()
	hash.Write([]byte(str))
	hashStr := hex.EncodeToString(hash.Sum(nil))

	return subtle.ConstantTimeCompare([]byte(hashStr), []byte(signature)) == 1
}

type Message struct {
	XMLName      xml.Name `xml:"xml"`
	ToUserName   string   `xml:"ToUserName"`
	FromUserName string   `xml:"FromUserName"`
	CreateTime   int64    `xml:"CreateTime"`
	MsgType      string   `xml:"MsgType"`
	Event        string   `xml:"Event"`
	EventKey     string   `xml:"EventKey"`
	Ticket       string   `xml:"Ticket"`
	Content      string   `xml:"Content"`
	MsgID        int64    `xml:"MsgId"`
}

type ReplyMessage struct {
	XMLName      xml.Name `xml:"xml"`
	ToUserName   string   `xml:"ToUserName"`
	FromUserName string   `xml:"FromUserName"`
	CreateTime   int64    `xml:"CreateTime"`
	MsgType      string   `xml:"MsgType"`
	Content      string   `xml:"Content,omitempty"`
}

type EventHandler func(ctx context.Context, msg *Message) (string, error)

func (c *WechatClient) ParseMessage(body io.Reader) (*Message, error) {
	data, err := io.ReadAll(body)
	if err != nil {
		return nil, fmt.Errorf("failed to read request body: %w", err)
	}

	var msg Message
	if err := xml.Unmarshal(data, &msg); err != nil {
		return nil, fmt.Errorf("failed to unmarshal xml: %w", err)
	}

	return &msg, nil
}

func (c *WechatClient) IsEncryptedMode(encryptType string) bool {
	return c.msgCrypt != nil && encryptType == "aes"
}

func (c *WechatClient) DecryptEchoStr(msgSignature, timestamp, nonce, echostr string) (string, error) {
	return c.msgCrypt.DecryptEchoStr(msgSignature, timestamp, nonce, echostr)
}

func (c *WechatClient) DecryptMessage(msgSignature, timestamp, nonce string, body []byte) ([]byte, error) {
	return c.msgCrypt.DecryptMessage(msgSignature, timestamp, nonce, body)
}

func (c *WechatClient) EncryptMessage(reply []byte, timestamp, nonce string) ([]byte, error) {
	return c.msgCrypt.EncryptMessage(reply, timestamp, nonce)
}


type QRCodeCreateReq struct {
	ExpireSeconds int              `json:"expire_seconds"`
	ActionName    string           `json:"action_name"`
	ActionInfo    QRCodeActionInfo `json:"action_info"`
}

type QRCodeActionInfo struct {
	Scene QRCodeScene `json:"scene"`
}

type QRCodeScene struct {
	SceneStr string `json:"scene_str,omitempty"`
	SceneID  int    `json:"scene_id,omitempty"`
}

type QRCodeCreateResp struct {
	Ticket        string `json:"ticket"`
	ExpireSeconds int    `json:"expire_seconds"`
	URL           string `json:"url"`
	ErrCode       int    `json:"errcode"`
	ErrMsg        string `json:"errmsg"`
}

type wechatErrCoder interface {
	wechatErr() (int, string)
}

func (r QRCodeCreateResp) wechatErr() (int, string)    { return r.ErrCode, r.ErrMsg }
func (r MPUserInfoResp) wechatErr() (int, string)      { return r.ErrCode, r.ErrMsg }
func (r TemplateMessageResp) wechatErr() (int, string) { return r.ErrCode, r.ErrMsg }

func isTokenExpiredErr(code int) bool {
	return code == 40001 || code == 42001
}

func withTokenRetry[T wechatErrCoder](ctx context.Context, c *WechatClient, fn func(token string) (*T, error)) (*T, error) {
	token, err := c.GetAccessToken(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to get access_token: %w", err)
	}

	resp, err := fn(token)
	if err != nil {
		return nil, err
	}

	code, msg := (*resp).wechatErr()
	if code == 0 {
		return resp, nil
	}

	if !isTokenExpiredErr(code) {
		return nil, fmt.Errorf("wechat error: %d - %s", code, msg)
	}

	c.ClearAccessToken()
	token, err = c.GetAccessToken(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to refresh access_token: %w", err)
	}

	resp, err = fn(token)
	if err != nil {
		return nil, err
	}

	code, msg = (*resp).wechatErr()
	if code != 0 {
		return nil, fmt.Errorf("wechat error: %d - %s", code, msg)
	}

	return resp, nil
}

func (c *WechatClient) CreateQRCode(ctx context.Context, scene string, expireSeconds int) (*QRCodeCreateResp, error) {
	req := &QRCodeCreateReq{
		ExpireSeconds: expireSeconds,
		ActionName:    "QR_STR_SCENE",
		ActionInfo: QRCodeActionInfo{
			Scene: QRCodeScene{SceneStr: scene},
		},
	}

	return withTokenRetry(ctx, c, func(token string) (*QRCodeCreateResp, error) {
		return request.Post[QRCodeCreateResp](c.wechatClient, ctx, "/cgi-bin/qrcode/create",
			req,
			request.WithQuery(request.Query{"access_token": token}),
		)
	})
}


type MPUserInfoResp struct {
	Subscribe     int    `json:"subscribe"`
	OpenID        string `json:"openid"`
	Nickname      string `json:"nickname"`
	Sex           int    `json:"sex"`
	Language      string `json:"language"`
	City          string `json:"city"`
	Province      string `json:"province"`
	Country       string `json:"country"`
	HeadImgURL    string `json:"headimgurl"`
	SubscribeTime int64  `json:"subscribe_time"`
	UnionID       string `json:"unionid"`
	Remark        string `json:"remark"`
	GroupID       int    `json:"groupid"`
	ErrCode       int    `json:"errcode"`
	ErrMsg        string `json:"errmsg"`
}

func (c *WechatClient) GetMPUserInfo(ctx context.Context, openID string) (*MPUserInfoResp, error) {
	return withTokenRetry(ctx, c, func(token string) (*MPUserInfoResp, error) {
		return request.Get[MPUserInfoResp](c.wechatClient, ctx, "/cgi-bin/user/info",
			request.WithQuery(request.Query{
				"access_token": token,
				"openid":       openID,
				"lang":         "zh_CN",
			}),
		)
	})
}


type TemplateMessageData struct {
	Value string `json:"value"`
	Color string `json:"color,omitempty"`
}

type TemplateMessage struct {
	ToUser      string                         `json:"touser"`
	TemplateID  string                         `json:"template_id"`
	URL         string                         `json:"url,omitempty"`
	MiniProgram *TemplateMiniProgram           `json:"miniprogram,omitempty"`
	Data        map[string]TemplateMessageData `json:"data"`
}

type TemplateMiniProgram struct {
	AppID    string `json:"appid"`
	PagePath string `json:"pagepath"`
}

type TemplateMessageResp struct {
	ErrCode int    `json:"errcode"`
	ErrMsg  string `json:"errmsg"`
	MsgID   int64  `json:"msgid"`
}

func (c *WechatClient) SendTemplateMessage(ctx context.Context, msg *TemplateMessage) error {
	resp, err := withTokenRetry(ctx, c, func(token string) (*TemplateMessageResp, error) {
		return request.Post[TemplateMessageResp](c.wechatClient, ctx, "/cgi-bin/message/template/send",
			msg,
			request.WithQuery(request.Query{"access_token": token}),
		)
	})
	if err != nil {
		c.logger.ErrorContext(ctx, "failed to send template message", "error", err, "touser", msg.ToUser)
		return fmt.Errorf("failed to send template message: %w", err)
	}

	c.logger.InfoContext(ctx, "template message sent", "touser", msg.ToUser, "msgid", resp.MsgID)
	return nil
}


type customMessageText struct {
	Content string `json:"content"`
}

type customMessageReq struct {
	ToUser  string            `json:"touser"`
	MsgType string            `json:"msgtype"`
	Text    customMessageText `json:"text"`
}

type customMessageResp struct {
	ErrCode int    `json:"errcode"`
	ErrMsg  string `json:"errmsg"`
}

func (r customMessageResp) wechatErr() (int, string) { return r.ErrCode, r.ErrMsg }

func (c *WechatClient) SendCustomTextMessage(ctx context.Context, openID, content string) error {
	req := &customMessageReq{
		ToUser:  openID,
		MsgType: "text",
		Text:    customMessageText{Content: content},
	}
	_, err := withTokenRetry(ctx, c, func(token string) (*customMessageResp, error) {
		return request.Post[customMessageResp](c.wechatClient, ctx, "/cgi-bin/message/custom/send",
			req,
			request.WithQuery(request.Query{"access_token": token}),
		)
	})
	if err != nil {
		c.logger.ErrorContext(ctx, "failed to send custom message", "error", err, "touser", openID)
		return fmt.Errorf("failed to send custom message: %w", err)
	}
	c.logger.InfoContext(ctx, "custom message sent", "touser", openID)
	return nil
}

//
