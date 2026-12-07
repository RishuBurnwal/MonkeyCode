package lifecycle

import (
	"context"
	"fmt"
	"log/slog"
	"slices"
	"sort"
	"sync"
	"time"

	"github.com/redis/go-redis/v9"

	"github.com/chaitin/MonkeyCode/backend/consts"
)

type Manager[I comparable, S State, M any] struct {
	redis       *redis.Client
	hooks       []Hook[I, S, M]
	logger      *slog.Logger
	mu          sync.RWMutex
	transitions map[S][]S
}

type Opt[I comparable, S State, M any] func(*Manager[I, S, M])

func WithLogger[I comparable, S State, M any](logger *slog.Logger) Opt[I, S, M] {
	return func(m *Manager[I, S, M]) {
		m.logger = logger
	}
}

//
//	    TaskStatePending:   {TaskStateRunning, TaskStateFailed},
//	    TaskStateRunning:   {TaskStateSucceeded, TaskStateFailed},
//	    TaskStateFailed:    {TaskStateRunning},
//	    TaskStateSucceeded: {},
//	})
func WithTransitions[I comparable, S State, M any](transitions map[S][]S) Opt[I, S, M] {
	return func(m *Manager[I, S, M]) {
		m.transitions = transitions
	}
}

func NewManager[I comparable, S State, M any](redis *redis.Client, opts ...Opt[I, S, M]) *Manager[I, S, M] {
	m := &Manager[I, S, M]{
		redis:       redis,
		hooks:       make([]Hook[I, S, M], 0),
		logger:      slog.Default(),
		transitions: make(map[S][]S),
	}
	for _, opt := range opts {
		opt(m)
	}
	return m
}

func (m *Manager[I, S, M]) Register(hooks ...Hook[I, S, M]) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.hooks = append(m.hooks, hooks...)
	sort.Slice(m.hooks, func(i, j int) bool {
		return m.hooks[i].Priority() > m.hooks[j].Priority()
	})
}

func (m *Manager[I, S, M]) Transition(ctx context.Context, id I, to S, metadata M) error {
	key := m.stateKey(id)

	fromRaw, _ := m.redis.HGet(ctx, key, "state").Result()
	var from S
	if fromRaw != "" {
		from = m.parseState(fromRaw)
	}
	if fromRaw == "" {
		from = m.defaultState()
	}

	if !m.isValidTransition(from, to) {
		return fmt.Errorf("invalid transition: %v -> %v", from, to)
	}

	now := time.Now()
	if err := m.redis.HSet(ctx, key, map[string]any{
		"state":      fmt.Sprintf("%v", to),
		"from_state": fmt.Sprintf("%v", from),
		"updated_at": now.UnixMilli(),
	}).Err(); err != nil {
		return err
	}

	m.mu.RLock()
	hooks := m.hooks
	m.mu.RUnlock()

	for _, hook := range hooks {
		if hook.Async() {
			go m.execHook(ctx, hook, id, from, to, metadata)
		} else {
			if err := m.execHook(ctx, hook, id, from, to, metadata); err != nil {
				m.logger.Error("hook failed", "hook", hook.Name(), "error", err)
				return fmt.Errorf("hook %s failed: %w", hook.Name(), err)
			}
		}
	}

	m.logger.Info("state transitioned", "id", id, "from", from, "to", to)
	return nil
}

func (m *Manager[I, S, M]) GetState(ctx context.Context, id I) (S, error) {
	state, err := m.redis.HGet(ctx, m.stateKey(id), "state").Result()
	if err != nil {
		var zero S
		return zero, err
	}
	return m.parseState(state), nil
}

func (m *Manager[I, S, M]) execHook(ctx context.Context, hook Hook[I, S, M], id I, from, to S, metadata M) error {
	defer func() {
		if r := recover(); r != nil {
			m.logger.Error("hook panic", "hook", hook.Name(), "recover", r)
		}
	}()
	return hook.OnStateChange(ctx, id, from, to, metadata)
}

func (m *Manager[I, S, M]) stateKey(id I) string {
	return fmt.Sprintf("lifecycle:%v", id)
}

func (m *Manager[I, S, M]) defaultState() S {
	var zero S
	return zero
}

func (m *Manager[I, S, M]) parseState(s string) S {
	return S(s)
}

func (m *Manager[I, S, M]) isValidTransition(from, to S) bool {
	if len(m.transitions) == 0 {
		return true
	}
	allowed := m.transitions[from]
	if allowed == nil {
		return false
	}
	return slices.Contains(allowed, to)
}


func TaskTransitions() map[consts.TaskStatus][]consts.TaskStatus {
	return map[consts.TaskStatus][]consts.TaskStatus{
		"":                          {consts.TaskStatusPending},
		consts.TaskStatusPending:    {consts.TaskStatusProcessing, consts.TaskStatusError},
		consts.TaskStatusProcessing: {consts.TaskStatusFinished, consts.TaskStatusError},
		consts.TaskStatusError:      {consts.TaskStatusProcessing},
	}
}

func VMTransitions() map[VMState][]VMState {
	return map[VMState][]VMState{
		"":               {VMStatePending, VMStateCreating, VMStateRecycled},
		VMStatePending:   {VMStateCreating, VMStateFailed, VMStateRecycled},
		VMStateCreating:  {VMStateRunning, VMStateFailed, VMStateRecycled},
		VMStateRunning:   {VMStateSucceeded, VMStateFailed, VMStateRecycled},
		VMStateFailed:    {VMStateRunning, VMStateRecycled},
		VMStateSucceeded: {VMStateRecycled},
	}
}
