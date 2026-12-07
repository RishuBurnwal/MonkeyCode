ALTER TABLE notify_channels ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- WeChat official account binding concurrency protection: the same user can have at most one active wechat_mp channel.
-- The business layer HandleBindEvent checks first and then writes. There is no transaction isolation, and concurrent code scanning will cause repeated insertion.
-- Partial unique index covers all; does not constrain other kinds (retaining multi-channel scenarios such as webhook).
CREATE UNIQUE INDEX IF NOT EXISTS idx_notify_channels_wechat_mp_owner
    ON notify_channels (owner_id)
    WHERE kind = 'wechat_mp' AND deleted_at IS NULL;

ALTER TABLE notify_channels ADD COLUMN IF NOT EXISTS target_id VARCHAR(64) DEFAULT '' NOT NULL;

-- HandleUnsubscribe checks all channels bound to the openid by openid; with the kind prefix, ensure that only the wechat_mp line is scanned.
CREATE INDEX IF NOT EXISTS idx_notify_channels_kind_target_id
    ON notify_channels (kind, target_id)
    WHERE deleted_at IS NULL;
