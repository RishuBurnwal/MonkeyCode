package template

import (
	"fmt"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/pkg/notify/channel"
)

type QuotaRefreshedRenderer struct{}

func (r *QuotaRefreshedRenderer) EventType() consts.NotifyEventType {
	return consts.NotifyEventQuotaRefreshed
}

func (r *QuotaRefreshedRenderer) Render(event *domain.NotifyEvent) (channel.Message, error) {
	title := "💎 Membership free quota refreshed"
	body := fmt.Sprintf("### %s\n\n", title)
	if event.Payload.UserName != "" {
		body += fmt.Sprintf("**Account**: %s\n\n", event.Payload.UserName)
	}
	body += "Your free quota for today has been reset. Thanks for using MonkeyCode.\n\n"
	body += fmt.Sprintf("**Time**: %s", event.OccurredAt.Format("2006-01-02 15:04:05"))
	return channel.Message{Title: title, Body: body}, nil
}
