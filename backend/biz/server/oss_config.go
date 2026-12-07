package server

import (
	"context"

	"github.com/chaitin/MonkeyCode/backend/domain"
)

// ossServerConfigProvider reports a private (self-hosted) edition for OSS builds.
// The enterprise build injects a real provider via bridge.WithServerConfigProvider.
type ossServerConfigProvider struct{}

// NewOSSServerConfigProvider returns the OSS fallback ServerConfigProvider.
func NewOSSServerConfigProvider() domain.ServerConfigProvider { return &ossServerConfigProvider{} }

func (p *ossServerConfigProvider) GetServerConfig(context.Context) (domain.ServerConfig, error) {
	return domain.ServerConfig{Edition: domain.ProductEditionPrivate}, nil
}
