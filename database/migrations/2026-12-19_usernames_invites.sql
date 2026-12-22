-- Usernames + invitation states.
--
--   users.username            unique handle (stored lowercase). Login accepts it and a
--                             coach can invite by it. Existing accounts are backfilled
--                             from the start of their email.
--   athlete_invites.athlete_id  account the invite is for, when it already exists.
--   athlete_invites.rejected_at set when the athlete rejects the invite.
--
-- Idempotent. Apply on the live DB BEFORE deploying the matching backend:
--   psql "$DATABASE_URL" -f database/migrations/2026-12-19_usernames_invites.sql

BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(30);

-- Backfill one by one so a taken name gets a numeric suffix.
DO $$
DECLARE
    u RECORD;
    base TEXT;
    candidate TEXT;
    n INT;
BEGIN
    FOR u IN SELECT id, email FROM users WHERE username IS NULL ORDER BY created_at, id LOOP
        base := left(regexp_replace(lower(split_part(u.email, '@', 1)), '[^a-z0-9._-]', '', 'g'), 24);
        IF length(base) < 3 THEN base := base || 'user'; END IF;
        candidate := base;
        n := 1;
        WHILE EXISTS (SELECT 1 FROM users WHERE username = candidate) LOOP
            n := n + 1;
            candidate := base || n;
        END LOOP;
        UPDATE users SET username = candidate WHERE id = u.id;
    END LOOP;
END $$;

ALTER TABLE users ALTER COLUMN username SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username ON users (username);
ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_username_format;
ALTER TABLE users ADD CONSTRAINT chk_username_format CHECK (username ~ '^[a-z0-9._-]{3,30}$');

ALTER TABLE athlete_invites ADD COLUMN IF NOT EXISTS athlete_id  VARCHAR(32) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE athlete_invites ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_athlete_invites_athlete ON athlete_invites (athlete_id);

COMMIT;
