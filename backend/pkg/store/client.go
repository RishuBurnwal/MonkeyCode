package store

import (
	"context"
	"database/sql"
	"log/slog"

	"github.com/chaitin/MonkeyCode/backend/config"
)

type Client struct {
	db *sql.DB
}

func NewClient(cfg *config.Config, logger *slog.Logger) (*Client, error) {
	db, err := sql.Open("postgres", cfg.Database.Master)
	if err != nil {
		return nil, err
	}

	if err := db.Ping(); err != nil {
		return nil, err
	}

	logger.With("component", "db").Info("database connection established")

	return &Client{db: db}, nil
}

func (c *Client) QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error) {
	return c.db.QueryContext(ctx, query, args...)
}

func (c *Client) ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error) {
	return c.db.ExecContext(ctx, query, args...)
}

func (c *Client) Close() error {
	return c.db.Close()
}
