-- Per-user agent souls (system prompts). Exactly one row per user may be the
-- active default; the built-in soul is seeded lazily by the backend.
CREATE TABLE IF NOT EXISTS agent_souls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS agent_souls_user_id_idx ON agent_souls (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS agent_souls_user_default_uniq
    ON agent_souls (user_id) WHERE is_default;
CREATE UNIQUE INDEX IF NOT EXISTS agent_souls_user_system_uniq
    ON agent_souls (user_id) WHERE is_system;
