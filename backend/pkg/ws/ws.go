package ws

import (
	"context"
	"encoding/json"
	"net/http"
	"sync"

	"github.com/coder/websocket"
)

type WebsocketManager struct {
	conn   *websocket.Conn
	ip     string
	realIP string
	mu     sync.Mutex
}

func Accept(w http.ResponseWriter, r *http.Request) (*WebsocketManager, error) {
	conn, err := websocket.Accept(w, r, &websocket.AcceptOptions{
		InsecureSkipVerify: true,
	})
	if err != nil {
		return nil, err
	}
	return &WebsocketManager{
		conn: conn,
		ip:   r.Header.Get("X-Real-IP"),
	}, nil
}

func (w *WebsocketManager) WriteJSON(v any) error {
	w.mu.Lock()
	defer w.mu.Unlock()
	b, err := json.Marshal(v)
	if err != nil {
		return err
	}
	return w.conn.Write(context.Background(), websocket.MessageText, b)
}

func (w *WebsocketManager) ReadMessage() ([]byte, error) {
	_, data, err := w.conn.Read(context.Background())
	return data, err
}

func (w *WebsocketManager) Close() error {
	return w.conn.Close(websocket.StatusNormalClosure, "close")
}

func (w *WebsocketManager) Conn() *websocket.Conn {
	return w.conn
}

func (w *WebsocketManager) IP() string {
	return w.ip
}

func (w *WebsocketManager) RemoteAddr() string {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.realIP != "" {
		return w.realIP
	}
	return w.ip
}

func (w *WebsocketManager) SetRealIP(ip string) {
	w.mu.Lock()
	defer w.mu.Unlock()
	w.realIP = ip
}

type TaskConn struct {
	conns map[string]*WebsocketManager
	mu    sync.RWMutex
}

func NewTaskConn() *TaskConn {
	return &TaskConn{
		conns: make(map[string]*WebsocketManager),
	}
}

func (tc *TaskConn) Add(id string, conn *WebsocketManager) {
	tc.mu.Lock()
	defer tc.mu.Unlock()
	tc.conns[id] = conn
}

func (tc *TaskConn) Remove(id string) {
	tc.mu.Lock()
	defer tc.mu.Unlock()
	delete(tc.conns, id)
}

func (tc *TaskConn) Get(id string) (*WebsocketManager, bool) {
	tc.mu.RLock()
	defer tc.mu.RUnlock()
	conn, ok := tc.conns[id]
	return conn, ok
}

type ControlConn struct {
	conns map[string][]*WebsocketManager
	mu    sync.RWMutex
}

func NewControlConn() *ControlConn {
	return &ControlConn{
		conns: make(map[string][]*WebsocketManager),
	}
}

func (cc *ControlConn) Add(id string, conn *WebsocketManager) {
	cc.mu.Lock()
	defer cc.mu.Unlock()
	cc.conns[id] = append(cc.conns[id], conn)
}

func (cc *ControlConn) Remove(id string, conn *WebsocketManager) {
	cc.mu.Lock()
	defer cc.mu.Unlock()
	conns := cc.conns[id]
	for i, c := range conns {
		if c == conn {
			cc.conns[id] = append(conns[:i], conns[i+1:]...)
			break
		}
	}
	if len(cc.conns[id]) == 0 {
		delete(cc.conns, id)
	}
}

func (cc *ControlConn) Get(id string) ([]*WebsocketManager, bool) {
	cc.mu.RLock()
	defer cc.mu.RUnlock()
	conns, ok := cc.conns[id]
	return conns, ok
}

func (cc *ControlConn) Has(id string) bool {
	cc.mu.RLock()
	defer cc.mu.RUnlock()
	return len(cc.conns[id]) > 0
}
