package domain

import (
	"context"

	"github.com/google/uuid"
)

type WechatMPUsecase interface {
	CreateBindQRCode(ctx context.Context, userID uuid.UUID) (*BindQRCodeResp, error)
	Unbind(ctx context.Context, userID uuid.UUID) error
	HandleBindEvent(ctx context.Context, scene, mpOpenID string) (string, error)
	HandleUnsubscribe(ctx context.Context, mpOpenID string) error
	HandleTextMessage(ctx context.Context, msgID int64, mpOpenID, content string) (string, error)
}

type BindQRCodeResp struct {
	QRCodeURL string `json:"qrcode_url"`
	Ticket    string `json:"ticket"`
	ExpireSec int    `json:"expire_seconds"`
}

type TestPushReq struct {
	Title   string `json:"title" validate:"required"`
	Content string `json:"content" validate:"required"`
}
