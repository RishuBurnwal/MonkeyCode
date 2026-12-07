package doubao

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"
)

//
func dialDoubao(ctx context.Context, url, apiKey, resourceID string, payload fullClientPayload) (
	conn *websocket.Conn, requestID, logid string, err error,
) {
	requestID = uuid.NewString()

	hdr := http.Header{}
	hdr.Set("X-Api-Key", apiKey)
	hdr.Set("Authorization", "Bearer "+apiKey)
	hdr.Set("X-Api-Resource-Id", resourceID)
	hdr.Set("X-Api-Request-Id", requestID)
	hdr.Set("X-Api-Connect-Id", requestID)

	c, resp, err := websocket.DefaultDialer.DialContext(ctx, url, hdr)
	if err != nil {
		if resp != nil {
			logid = resp.Header.Get("X-Tt-Logid")
			return nil, requestID, logid, fmt.Errorf("dial doubao (logid=%s, status=%d): %w", logid, resp.StatusCode, err)
		}
		return nil, requestID, "", fmt.Errorf("dial doubao: %w", err)
	}
	logid = resp.Header.Get("X-Tt-Logid")

	payloadJSON, err := json.Marshal(payload)
	if err != nil {
		_ = c.Close()
		return nil, requestID, logid, fmt.Errorf("marshal payload: %w", err)
	}
	if err := c.WriteMessage(websocket.BinaryMessage, encodeFullClientRequest(payloadJSON)); err != nil {
		_ = c.Close()
		return nil, requestID, logid, fmt.Errorf("send full client req: %w", err)
	}

	_, msg, err := c.ReadMessage()
	if err != nil {
		_ = c.Close()
		return nil, requestID, logid, fmt.Errorf("read first resp: %w", err)
	}
	f, err := parseFrame(msg)
	if err != nil {
		_ = c.Close()
		return nil, requestID, logid, fmt.Errorf("parse first resp: %w", err)
	}
	if f.messageType == msgTypeServerError {
		_ = c.Close()
		msg := extractErrorMessage(f.payload)
		return nil, requestID, logid, fmt.Errorf("doubao reject (code=%d, logid=%s): %s", f.errorCode, logid, msg)
	}
	return c, requestID, logid, nil
}

func extractErrorMessage(payload []byte) string {
	if len(payload) == 0 {
		return ""
	}
	var e serverErrorPayload
	if err := json.Unmarshal(payload, &e); err == nil && e.Error != "" {
		return e.Error
	}
	return string(payload)
}
