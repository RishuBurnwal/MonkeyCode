package template

import (
	"fmt"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/pkg/notify/channel"
)

type TaskEndedRenderer struct{}

func (r *TaskEndedRenderer) EventType() consts.NotifyEventType {
	return consts.NotifyEventTaskEnded
}

func (r *TaskEndedRenderer) Render(event *domain.NotifyEvent) (channel.Message, error) {
	p := event.Payload
	title := "✅ Conversation finished"
	body := fmt.Sprintf("### %s\n\n", title)
	if p.UserName != "" {
		body += fmt.Sprintf("**User**: %s\n\n", p.UserName)
	}
	if p.TaskContent != "" {
		body += fmt.Sprintf("**Conversation**: %s\n\n", truncate(p.TaskContent, 200))
	}
	if p.RepoURL != "" {
		body += fmt.Sprintf("**Repository**: %s\n\n", p.RepoURL)
	}
	if p.ModelName != "" {
		body += fmt.Sprintf("**Model**: %s\n\n", p.ModelName)
	}
	if p.VMName != "" {
		body += fmt.Sprintf("**Dev environment**: %s\n\n", p.VMName)
	}
	if spec := formatVMSpec(p); spec != "" {
		body += fmt.Sprintf("**Spec**: %s\n\n", spec)
	}
	if p.TaskURL != "" {
		body += fmt.Sprintf("**Details**: [View task](%s)\n\n", p.TaskURL)
	}
	body += fmt.Sprintf("**Time**: %s", event.OccurredAt.Format("2006-01-02 15:04:05"))
	return channel.Message{Title: title, Body: body}, nil
}
