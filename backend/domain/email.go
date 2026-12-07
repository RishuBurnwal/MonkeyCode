package domain

import "context"

type EmailSender interface {
	SendResetPasswordEmail(ctx context.Context, to, username, resetURL string) error
	SendBindEmailVerification(ctx context.Context, to, username, verifyURL string) error
}
