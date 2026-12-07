BEGIN;

-- The (repo_id, name) unique index of agent_skills / agent_plugins does not have soft deletion filtering,
-- As a result, resources with the same name cannot be created/uploaded after soft deletion of old resources. Change to partial unique.

DROP INDEX IF EXISTS uniq_agent_skills_repo_name;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_agent_skills_repo_name
  ON agent_skills (repo_id, name)
  WHERE is_deleted = FALSE;

DROP INDEX IF EXISTS uniq_agent_plugins_repo_name;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_agent_plugins_repo_name
  ON agent_plugins (repo_id, name)
  WHERE is_deleted = FALSE;

-- When mcp_tools was changed to partial unique in 000020, only team_id was filtered,
-- Deleted_at is not filtered (check mcp_upstreams for the same migration). Make up.

DROP INDEX IF EXISTS idx_mcp_tools_scope_user_namespaced_name;
CREATE UNIQUE INDEX IF NOT EXISTS idx_mcp_tools_scope_user_namespaced_name
  ON mcp_tools USING btree (scope, user_id, namespaced_name)
  WHERE deleted_at IS NULL AND team_id IS NULL;

DROP INDEX IF EXISTS idx_mcp_tools_scope_team_namespaced_name;
CREATE UNIQUE INDEX IF NOT EXISTS idx_mcp_tools_scope_team_namespaced_name
  ON mcp_tools USING btree (scope, team_id, namespaced_name)
  WHERE deleted_at IS NULL AND team_id IS NOT NULL;

COMMIT;
