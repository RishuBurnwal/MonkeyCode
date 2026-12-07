package taskflow

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"

	"github.com/coder/websocket"
)

type ReportEntry struct {
	ID     string `json:"id"`
	Source string `json:"source"`
	Ts     int64  `json:"ts"`
	Data   []byte `json:"data"`
}

type ReportsStream struct {
	ctx    context.Context
	cancel context.CancelCauseFunc
	conn   *websocket.Conn
}

var _ Reporter = (*ReportsStream)(nil)

func (r *ReportsStream) BlockRead(fn func(ReportEntry)) error {
	for {
		select {
		case <-r.ctx.Done():
			return r.ctx.Err()
		default:
		}

		tp, data, err := r.conn.Read(r.ctx)
		if err != nil {
			return err
		}

		switch tp {
		case websocket.MessageText:
			var entry ReportEntry
			if err := json.Unmarshal(data, &entry); err != nil {
				slog.With("error", err).ErrorContext(context.Background(), "failed to unmarshal report entry")
				continue
			}
			fn(entry)
		case websocket.MessageBinary:
		}
	}
}

func (r *ReportsStream) Stop() {
	r.cancel(fmt.Errorf("stop by user"))
}
