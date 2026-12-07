package domain

import (
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
)

type CloseTerminalReq struct {
	ID         string `json:"id" query:"id" param:"id" validate:"required"`
	TerminalID string `json:"terminal_id" param:"terminal_id" validate:"required"`
}

type TerminalReq struct {
	ID            string `json:"id" query:"id" param:"id" validate:"required"`
	TerminalID    string `json:"terminal_id" query:"terminal_id"`
	Exec          string `json:"exec" query:"exec"`
	Col           int    `json:"col" query:"col"`
	Row           int    `json:"row" query:"row"`
	EnvironmentID string `json:"-"`
	HostID        string `json:"-"`
	VmID          string `json:"-"`
}

type JoinTerminalReq struct {
	TerminalID string `json:"terminal_id" query:"terminal_id"`
	Password   string `json:"password" query:"password"`
	Col        int    `json:"col" query:"col"`
	Row        int    `json:"row" query:"row"`
}

type SharedTerminal struct {
	ID         string              `json:"id" query:"id" param:"id" validate:"required"`
	Mode       consts.TerminalMode `json:"mode" query:"mode"`
	TerminalID string              `json:"terminal_id" query:"terminal_id"`
	User       *User               `json:"user"`
}

type ShareTerminalReq struct {
	ID         string              `json:"id" query:"id" param:"id" validate:"required"`
	Mode       consts.TerminalMode `json:"mode" query:"mode"`
	TerminalID string              `json:"terminal_id" query:"terminal_id"`
}

type ShareTerminalResp struct {
	Password string `json:"password"`
}

type TerminalSession struct {
	ID        string              `json:"id"`
	Type      consts.TerminalType `json:"type"`
	CreatedAt int64               `json:"created_at"`
	UpdatedAt int64               `json:"updated_at"`
	IsActive  bool                `json:"is_active"`
}

type Terminal struct {
	ID             string `json:"id"`
	Title          string `json:"title"`
	ConnectedCount uint32 `json:"connected_count"`
	CreatedAt      int64  `json:"created_at"`
}

func (t *Terminal) From(src *taskflow.Terminal) *Terminal {
	if src == nil {
		return t
	}
	t.ID = src.ID
	t.Title = src.Title
	t.ConnectedCount = src.ConnectedCount
	t.CreatedAt = src.CreatedAt
	return t
}
