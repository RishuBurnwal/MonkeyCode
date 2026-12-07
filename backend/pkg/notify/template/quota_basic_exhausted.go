package template

import (
	"fmt"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/pkg/notify/channel"
)

type QuotaBasicExhaustedRenderer struct{}

func (r *QuotaBasicExhaustedRenderer) EventType() consts.NotifyEventType {
	return consts.NotifyEventQuotaBasicExhausted
}

func (r *QuotaBasicExhaustedRenderer) Render(event *domain.NotifyEvent) (channel.Message, error) {
	title := "⛔ Daily basic model quota exhausted"
	body := fmt.Sprintf("### %s\n\n", title)
	if event.Payload.UserName != "" {
		body += fmt.Sprintf("**Account**: %s\n\n", event.Payload.UserName)
	}
	body += "The free quota for basic models is used up for today. Upgrade your plan or wait for tomorrow's refresh.\n\n"
	body += fmt.Sprintf("**Time**: %s", event.OccurredAt.Format("2006-01-02 15:04:05"))
	return channel.Message{Title: title, Body: body}, nil
}
