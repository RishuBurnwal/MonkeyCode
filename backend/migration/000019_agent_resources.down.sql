BEGIN;

-- Up creates all agent_* tables, down directly DROPs (including cascaded indexes/constraints).
-- Delete by foreign key dependency in reverse order.
DROP TABLE IF EXISTS agent_skill_group_bindings;
DROP TABLE IF EXISTS agent_skill_versions;
DROP TABLE IF EXISTS agent_plugin_versions;
DROP TABLE IF EXISTS agent_sync_jobs;
DROP TABLE IF EXISTS agent_skills;
DROP TABLE IF EXISTS agent_plugins;
DROP TABLE IF EXISTS agent_skill_repos;
DROP TABLE IF EXISTS agent_plugin_repos;
DROP TABLE IF EXISTS agent_rule_versions;
DROP TABLE IF EXISTS agent_rules;

COMMIT;
