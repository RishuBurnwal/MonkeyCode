-- 旧 dev 曾将专家表作为 000069 发布。不要在缺少新版 000069 的库上静默跳过审计结构。
DO $$
BEGIN
    PERFORM audit_safe, audit_reason FROM rules LIMIT 0;
    PERFORM audit_safe, audit_reason FROM skills LIMIT 0;
END;
$$;

CREATE TABLE IF NOT EXISTS expert_session_scopes (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id uuid NOT NULL,
    expert_id uuid REFERENCES experts(id) ON DELETE CASCADE,
    revision bigint NOT NULL CHECK (revision > 0),
    scope_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    PRIMARY KEY (user_id, session_id)
);
CREATE OR REPLACE VIEW effective_resource_grants AS
SELECT resource_type, resource_id, user_id, group_id, all_users, access_level, usage_requirement
FROM resource_access_grants;
