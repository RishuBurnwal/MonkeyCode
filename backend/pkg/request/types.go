package request

import (
	"context"
	"fmt"
	"net/http"
)

type Ctx struct {
	body        any
	header      Header
	query       Query
	contentType string
	hook        func(http.Header)
	ctx         context.Context
	client      *http.Client
}

type Response[T any] struct {
	Code    int    `json:"code"`
	Data    T      `json:"data"`
	Message string `json:"message"`
}

type Query map[string]string

type Header map[string]string

type HTTPError struct {
	StatusCode int
	Body       []byte
}

func (e *HTTPError) Error() string {
	if e == nil {
		return ""
	}
	return fmt.Sprintf("HTTP %d: %s", e.StatusCode, string(e.Body))
}
