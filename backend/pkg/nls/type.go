package nls

import (
	"log/slog"

	nls "github.com/aliyun/alibabacloud-nls-go-sdk"
	"github.com/redis/go-redis/v9"

	"github.com/chaitin/MonkeyCode/backend/config"
)

type RecognitionResult struct {
	Text      string `json:"text"`
	IsFinal   bool   `json:"is_final"`
	UserID    string `json:"user_id"`
	Timestamp int64  `json:"timestamp"`
}

type SpeechRecognitionResponse struct {
	Header  RecognitionHeader  `json:"header"`
	Payload RecognitionPayload `json:"payload"`
}

type RecognitionHeader struct {
	Namespace  string `json:"namespace"`
	Name       string `json:"name"`
	Status     int    `json:"status"`
	MessageID  string `json:"message_id"`
	TaskID     string `json:"task_id"`
	StatusText string `json:"status_text"`
}

type RecognitionPayload struct {
	Result   string `json:"result"`
	Duration int    `json:"duration"`
}

type CallbackParam struct {
	Logger    *nls.NlsLogger
	SessionID string
	ResultCh  chan<- RecognitionResult
	UserID    string
}

type NLS struct {
	redis  *redis.Client
	cfg    *config.Config
	logger *slog.Logger
}
