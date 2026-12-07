package delayqueue

import (
	"log/slog"
	"time"

	"github.com/redis/go-redis/v9"
)

type TaskSummaryPayload struct {
	TaskID    string `json:"task_id"`
	CreatedAt int64  `json:"created_at"`
}

type TaskSummaryQueue struct {
	*RedisDelayQueue[*TaskSummaryPayload]
}

func NewTaskSummaryQueue(redis *redis.Client, logger *slog.Logger) *TaskSummaryQueue {
	queue := NewRedisDelayQueue(
		redis, logger,
		WithPrefix[*TaskSummaryPayload]("mcai:tasksummary"),
		WithPollInterval[*TaskSummaryPayload](10*time.Second),
		WithMaxAttempts[*TaskSummaryPayload](3),
		WithRequeueDelay[*TaskSummaryPayload](30*time.Second),
	)
	return &TaskSummaryQueue{queue}
}
