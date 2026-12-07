package entx

import (
	"entgo.io/ent/schema"
)

type CursorKind string

const (
	CursorKindCreatedAt CursorKind = "created_at"
	CursorKindUpdatedAt CursorKind = "updated_at"
)

type CursorPagination struct {
	Kind CursorKind `json:"kind"`
}

var _ schema.Annotation = (*CursorPagination)(nil)

func NewCursor(kind CursorKind) CursorPagination {
	return CursorPagination{
		Kind: kind,
	}
}

func (CursorPagination) Name() string {
	return "CursorPagination"
}
