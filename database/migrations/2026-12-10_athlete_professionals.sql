-- Many-to-many athlete <-> professional link.
--
--   athlete_professionals — replaces users.trainer_id as the single source of
--                           truth for "who works with this athlete". An
--                           athlete can have several coaches (different
--                           proposals) and, later, a nutritionist.
--     kind   : coach | nutritionist (only coach is used for now)
--     status : pending | active | ended (only active grants access; pending is
--              reserved for the upcoming athlete -> coach request flow)
--
-- Backfills one active coach row per athlete from users.trainer_id. The
-- trainer_id column is kept (no longer read or written by the backend) and will
-- be dropped in a later migration once this is verified in production.
-- Idempotent. Apply on the live DB BEFORE deploying the matching backend:
--   psql "$DATABASE_URL" -f database/migrations/2026-12-10_athlete_professionals.sql

CREATE TABLE IF NOT EXISTS athlete_professionals (
    athlete_id      VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    professional_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind            VARCHAR(16) NOT NULL DEFAULT 'coach'  CHECK (kind   IN ('coach', 'nutritionist')),
    status          VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'ended')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (athlete_id, professional_id),
    CONSTRAINT chk_professional_not_self CHECK (athlete_id <> professional_id)
);

CREATE INDEX IF NOT EXISTS idx_athlete_professionals_pro
    ON athlete_professionals (professional_id, status);

ALTER TABLE athlete_professionals ENABLE ROW LEVEL SECURITY;

INSERT INTO athlete_professionals (athlete_id, professional_id, kind, status)
SELECT id, trainer_id, 'coach', 'active'
  FROM users
 WHERE role = 'athlete' AND trainer_id IS NOT NULL
ON CONFLICT (athlete_id, professional_id) DO NOTHING;
