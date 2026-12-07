package notify

import (
	"context"
	"log/slog"
	"sync"

	"github.com/chaitin/MonkeyCode/backend/pkg/notify/dispatcher"
)

type Service struct {
	dispatcher *dispatcher.Dispatcher
	logger     *slog.Logger
	cancel     context.CancelFunc
	wg         sync.WaitGroup
}

func NewService(
	disp *dispatcher.Dispatcher,
	logger *slog.Logger,
) *Service {
	return &Service{
		dispatcher: disp,
		logger:     logger.With("module", "notify.service"),
	}
}

func (s *Service) Start(ctx context.Context) {
	ctx, s.cancel = context.WithCancel(ctx)

	s.dispatcher.Start(ctx)

	s.logger.InfoContext(ctx, "notify service started")
}

func (s *Service) Close() {
	if s.cancel != nil {
		s.cancel()
	}
	s.dispatcher.Close()
	s.wg.Wait()
	s.logger.Info("notify service stopped")
}
