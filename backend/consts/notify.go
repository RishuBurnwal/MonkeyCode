package consts

type NotifyEventType string

const (
	NotifyEventTaskCreated         NotifyEventType = "task.created"
	NotifyEventTaskEnded           NotifyEventType = "task.ended"
	NotifyEventVMExpiringSoon      NotifyEventType = "vm.expiring_soon"
	NotifyEventQuotaRefreshed      NotifyEventType = "quota.refreshed"
	NotifyEventQuotaBasicExhausted NotifyEventType = "quota.basic_exhausted"
	NotifyEventQuotaProExhausted   NotifyEventType = "quota.pro_exhausted"
	NotifyEventQuotaUltraExhausted NotifyEventType = "quota.ultra_exhausted"
)

type NotifyEventTypeInfo struct {
	Type        NotifyEventType `json:"type"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
}

var AllNotifyEventTypes = []NotifyEventTypeInfo{
	{Type: NotifyEventTaskCreated, Name: "Task created", Description: "A new task was created"},
	{Type: NotifyEventTaskEnded, Name: "Conversation completed", Description: "One conversation round in a task completed"},
	{Type: NotifyEventVMExpiringSoon, Name: "Development environment expiring soon", Description: "The development environment is about to expire and be recycled"},
	{Type: NotifyEventQuotaRefreshed, Name: "Member quota refreshed", Description: "Daily free quota refresh reminder (members only)"},
	{Type: NotifyEventQuotaBasicExhausted, Name: "Basic model quota exhausted today", Description: "Daily free quota for the basic model is exhausted"},
	{Type: NotifyEventQuotaProExhausted, Name: "Pro model quota exhausted today", Description: "Daily free quota for the pro model is exhausted"},
	{Type: NotifyEventQuotaUltraExhausted, Name: "Ultra model quota exhausted today", Description: "Daily free quota for the ultra model is exhausted"},
}

var globalNotifyEventTypes = []NotifyEventTypeInfo{
	{Type: NotifyEventTaskCreated, Name: "Create task", Description: "New task created"},
	{Type: NotifyEventTaskEnded, Name: "Conversation completed", Description: "A conversation round in the task has completed"},
	{Type: NotifyEventVMExpiringSoon, Name: "Development environment expiring soon", Description: "Development environment expiration reminder"},
	{Type: NotifyEventQuotaRefreshed, Name: "Member free quota refreshed", Description: "Daily free quota refresh reminder for members"},
	{Type: NotifyEventQuotaBasicExhausted, Name: "Basic model quota exhausted today", Description: "Daily free quota exhaustion reminder for Basic models"},
	{Type: NotifyEventQuotaProExhausted, Name: "Pro model quota exhausted today", Description: "Daily free quota exhaustion reminder for Pro models"},
	{Type: NotifyEventQuotaUltraExhausted, Name: "Ultra model quota exhausted today", Description: "Daily free quota exhaustion reminder for Ultra models"},
}

func NotifyEventTypesForRegion(region string) []NotifyEventTypeInfo {
	if region == "global" {
		return cloneNotifyEventTypes(globalNotifyEventTypes)
	}
	return cloneNotifyEventTypes(AllNotifyEventTypes)
}

func cloneNotifyEventTypes(src []NotifyEventTypeInfo) []NotifyEventTypeInfo {
	out := make([]NotifyEventTypeInfo, len(src))
	copy(out, src)
	return out
}

var WechatMPFixedNotifyEventTypes = []NotifyEventType{
	NotifyEventVMExpiringSoon,
	NotifyEventQuotaRefreshed,
	NotifyEventQuotaBasicExhausted,
	NotifyEventQuotaProExhausted,
	NotifyEventQuotaUltraExhausted,
}

func MergeWechatMPNotifyEventTypes(extra []NotifyEventType) []NotifyEventType {
	merged := make([]NotifyEventType, 0, len(WechatMPFixedNotifyEventTypes)+len(extra))
	for _, eventType := range WechatMPFixedNotifyEventTypes {
		merged = append(merged, eventType)
	}
	for _, eventType := range extra {
		exists := false
		for _, fixedEventType := range merged {
			if fixedEventType == eventType {
				exists = true
				break
			}
		}
		if !exists {
			merged = append(merged, eventType)
		}
	}
	return merged
}

type NotifyChannelKind string

const (
	NotifyChannelDingTalk NotifyChannelKind = "dingtalk"
	NotifyChannelFeishu   NotifyChannelKind = "feishu"
	NotifyChannelWeCom    NotifyChannelKind = "wecom"
	NotifyChannelWebhook  NotifyChannelKind = "webhook"
	NotifyChannelWechatMP NotifyChannelKind = "wechat_mp"
)

type NotifyOwnerType string

const (
	NotifyOwnerUser NotifyOwnerType = "user"
	NotifyOwnerTeam NotifyOwnerType = "team"
)

type NotifySendStatus string

const (
	NotifySendOK      NotifySendStatus = "ok"
	NotifySendFailed  NotifySendStatus = "failed"
	NotifySendSkipped NotifySendStatus = "skipped"
)

const (
	// NotifyEventStreamKey Redis Stream key for notify events
	NotifyEventStreamKey = "mcai:notify:stream"
	NotifyEventConsumerGroup = "notify-dispatcher"
	VMExpireWarningQueueKey = "vmexpirewarn:queue"
)
