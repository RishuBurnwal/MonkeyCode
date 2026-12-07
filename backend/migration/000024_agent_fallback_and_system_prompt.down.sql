ALTER TABLE users DROP COLUMN IF EXISTS agent_fallback_model_id;
ALTER TABLE users DROP COLUMN IF EXISTS agent_fallback_enabled;
ALTER TABLE users DROP COLUMN IF EXISTS system_prompt;
