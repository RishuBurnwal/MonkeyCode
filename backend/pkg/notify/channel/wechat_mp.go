package channel

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/pkg/msgpush"
)

//
//
//
//  1. vm.expiring_soon —— thing16/thing3/time2/thing25/time35
//
type WechatMPSender struct {
	cfg          *config.Config
	wechatClient *msgpush.WechatClient
}

const quotaJumpURL = "https://monkeycode-ai.com"

func NewWechatMPSender(cfg *config.Config, wechatClient *msgpush.WechatClient) *WechatMPSender {
	return &WechatMPSender{cfg: cfg, wechatClient: wechatClient}
}

func (s *WechatMPSender) Kind() consts.NotifyChannelKind {
	return consts.NotifyChannelWechatMP
}

func (s *WechatMPSender) Validate(cfg *ChannelConfig) error {
	if cfg.TargetID == "" {
		return fmt.Errorf("wechat_mp: missing openid (target_id)")
	}
	return nil
}

func (s *WechatMPSender) Send(ctx context.Context, cfg *ChannelConfig, event *domain.NotifyEvent, msg Message) error {
	openID := cfg.TargetID
	if openID == "" {
		return fmt.Errorf("wechat_mp: missing openid (target_id)")
	}

	templateID, data, url := s.buildTemplate(event, msg)
	if templateID == "" {
		return fmt.Errorf("wechat_mp: no template configured for event %s", event.EventType)
	}

	eventType := ""
	refID := ""
	userID := ""
	if event != nil {
		eventType = string(event.EventType)
		refID = event.RefID
		userID = event.SubjectUserID.String()
	}
	logger := slog.With("module", "wechat_mp.sender", "user_id", userID, "openid", openID)
	logger.InfoContext(ctx, "wechat mp sender: sending template message",
		"template_id", templateID,
		"event_type", eventType,
		"ref_id", refID,
		"data", data,
		"url", url,
	)

	err := s.wechatClient.SendTemplateMessage(ctx, &msgpush.TemplateMessage{
		ToUser:     openID,
		TemplateID: templateID,
		URL:        url,
		Data:       data,
	})
	if err != nil {
		logger.ErrorContext(ctx, "wechat mp sender: send failed",
			"event_type", eventType,
			"ref_id", refID,
			"error", err,
		)
	}
	return err
}

func (s *WechatMPSender) buildTemplate(event *domain.NotifyEvent, msg Message) (templateID string, data map[string]msgpush.TemplateMessageData, url string) {
	if event != nil {
		templateID = s.cfg.Wechat.MP.Templates[string(event.EventType)]
	}

	if event != nil && event.EventType == consts.NotifyEventQuotaRefreshed {
		data = s.buildQuotaRefreshedFields(event)
		url = quotaJumpURL
		return
	}

	if event != nil && isQuotaExhaustedEvent(event.EventType) {
		data = s.buildQuotaFields(event)
		url = quotaJumpURL
		return
	}

	thing16, thing3, time2, thing25, time35 := s.buildFields(event, msg)
	data = map[string]msgpush.TemplateMessageData{
		"thing16": {Value: thing16},
		"thing3":  {Value: thing3},
		"time2":   {Value: time2},
		"thing25": {Value: thing25},
		"time35":  {Value: time35},
	}
	if event != nil {
		url = event.Payload.TaskURL
	}
	return
}

func isQuotaExhaustedEvent(t consts.NotifyEventType) bool {
	switch t {
	case consts.NotifyEventQuotaBasicExhausted,
		consts.NotifyEventQuotaProExhausted,
		consts.NotifyEventQuotaUltraExhausted:
		return true
	}
	return false
}

func (s *WechatMPSender) buildQuotaRefreshedFields(event *domain.NotifyEvent) map[string]msgpush.TemplateMessageData {
	const thingMax = 20
	userName := "-"
	if event.Payload.UserName != "" {
		userName = truncateRune(event.Payload.UserName, thingMax)
	}
	return map[string]msgpush.TemplateMessageData{
		"thing20": {Value: userName},
		"thing9":  {Value: "MonkeyCode"},
		"thing12": {Value: "Member quota refreshed"},
		"time7":   {Value: time.Now().Format("2006-01-02 15:04:05")},
	}
}

//
func (s *WechatMPSender) buildQuotaFields(event *domain.NotifyEvent) map[string]msgpush.TemplateMessageData {
	const thingMax = 20
	userName := "-"
	if event.Payload.UserName != "" {
		userName = truncateRune(event.Payload.UserName, thingMax)
	}
	return map[string]msgpush.TemplateMessageData{
		"thing17": {Value: "MonkeyCode"},
		"thing8":  {Value: userName},
		"const4":  {Value: quotaReason(event.EventType)},
		"time10":  {Value: time.Now().Format("2006-01-02 15:04:05")},
	}
}

func quotaReason(t consts.NotifyEventType) string {
	switch t {
	case consts.NotifyEventQuotaRefreshed:
		return "Member free quota has been reset"
	case consts.NotifyEventQuotaBasicExhausted:
		return "The basic model quota is exhausted for today"
	case consts.NotifyEventQuotaProExhausted:
		return "The pro model quota is exhausted for today"
	case consts.NotifyEventQuotaUltraExhausted:
		return "The ultra model quota is exhausted for today"
	}
	return "-"
}

func (s *WechatMPSender) buildFields(event *domain.NotifyEvent, msg Message) (thing16, thing3, time2, thing25, time35 string) {
	const thingMax = 20
	nowStr := time.Now().Format("2006-01-02 15:04:05")

	thing3 = "The task has been idle for a long time and will be terminated automatically"
	thing25 = "Open the task and continue the conversation before expiry to reactivate it"
	time2 = nowStr

	defer func() {
		thing16 = truncateRune(thing16, thingMax)
		if thing16 == "" {
			thing16 = "-"
		}
		if time35 == "" {
			time35 = nowStr
		}
	}()

	if event == nil {
		thing16 = msg.Title
		return
	}

	p := event.Payload
	switch {
	case p.TaskTitle != "":
		thing16 = p.TaskTitle
	case p.TaskSummary != "":
		thing16 = p.TaskSummary
	default:
		thing16 = p.TaskContent
	}

	if p.ExpiresAt != nil {
		time35 = p.ExpiresAt.Format("2006-01-02 15:04:05")
	} else {
		time35 = event.OccurredAt.Format("2006-01-02 15:04:05")
	}
	return
}

func truncateRune(s string, max int) string {
	if max <= 0 {
		return ""
	}
	r := []rune(s)
	if len(r) <= max {
		return s
	}
	if max == 1 {
		return "…"
	}
	return string(r[:max-1]) + "…"
}
