-- FitCore — PostgreSQL schema
-- Apply with: psql "$DATABASE_URL" -f database/schema.sql
-- Portable across Supabase and GCP Cloud SQL for Postgres.

DROP TABLE IF EXISTS athlete_professionals CASCADE;
DROP TABLE IF EXISTS athlete_invites CASCADE;
DROP TABLE IF EXISTS notifications  CASCADE;
DROP TABLE IF EXISTS messages       CASCADE;
DROP TABLE IF EXISTS session_logs   CASCADE;
DROP TABLE IF EXISTS sessions       CASCADE;
DROP TABLE IF EXISTS planifications CASCADE;
DROP TABLE IF EXISTS routines       CASCADE;
DROP TABLE IF EXISTS exercises      CASCADE;
DROP TABLE IF EXISTS users          CASCADE;

CREATE TABLE users (
    id            VARCHAR(32)  PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(16)  NOT NULL CHECK (role IN ('trainer', 'athlete')),
    name          VARCHAR(120) NOT NULL,
    -- Unique handle (lowercase): login and invitations accept it.
    username      VARCHAR(30)  NOT NULL UNIQUE CONSTRAINT chk_username_format CHECK (username ~ '^[a-z0-9._-]{3,30}$'),
    avatar        VARCHAR(8),
    -- DEPRECATED: replaced by athlete_professionals (migration
    -- 2026-12-10_athlete_professionals.sql). No longer read or written by the
    -- backend; kept until a later migration drops it.
    trainer_id    VARCHAR(32)  REFERENCES users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT chk_trainer_only_athletes CHECK (trainer_id IS NULL OR role = 'athlete')
);

CREATE INDEX idx_users_trainer ON users (trainer_id);

-- Athlete <-> professional link (many-to-many). Source of truth for "who
-- works with this athlete": an athlete can have several coaches (and later a
-- nutritionist). Only status = 'active' grants access; 'pending' is reserved
-- for the athlete -> coach request flow. Each coach only reaches the plans they
-- created (planifications.created_by).
CREATE TABLE athlete_professionals (
    athlete_id      VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    professional_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind            VARCHAR(16) NOT NULL DEFAULT 'coach'  CHECK (kind   IN ('coach', 'nutritionist')),
    status          VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'ended')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (athlete_id, professional_id),
    CONSTRAINT chk_professional_not_self CHECK (athlete_id <> professional_id)
);

CREATE INDEX idx_athlete_professionals_pro ON athlete_professionals (professional_id, status);

-- Single-use coach invitations (new or existing athletes). Only the sha256 of the
-- token is stored. Invitations are answered inside the app.
CREATE TABLE athlete_invites (
    id          BIGSERIAL    PRIMARY KEY,
    trainer_id  VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  CHAR(64)     NOT NULL UNIQUE,
    email       VARCHAR(255),
    name        VARCHAR(120),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ  NOT NULL,
    used_at     TIMESTAMPTZ,
    used_by     VARCHAR(32)  REFERENCES users(id) ON DELETE SET NULL,
    athlete_id  VARCHAR(32)  REFERENCES users(id) ON DELETE CASCADE,  -- existing account, if any
    rejected_at TIMESTAMPTZ
);

CREATE INDEX idx_athlete_invites_trainer ON athlete_invites (trainer_id);
CREATE INDEX idx_athlete_invites_athlete ON athlete_invites (athlete_id);

-- Exercise catalog. Muscle tagging is now an array (primary/secondary) instead
-- of the single VARCHAR `muscle` column the table originally had — see
-- database/migrations/2026-06-04_extend_exercises.sql for the live-DB path.
CREATE TABLE exercises (
    id                VARCHAR(32)  PRIMARY KEY,
    name              VARCHAR(120) NOT NULL,
    second_name       VARCHAR(120),
    type              VARCHAR(40)  NOT NULL,
    equipment         VARCHAR(40),
    primary_muscles   TEXT[]       NOT NULL DEFAULT '{}',
    secondary_muscles TEXT[]       NOT NULL DEFAULT '{}',
    icon_url          VARCHAR(500),
    video_url         VARCHAR(500),
    model_image_url   VARCHAR(500),
    description       TEXT,
    built_in          BOOLEAN      NOT NULL DEFAULT false,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_exercises_type ON exercises (type);
-- GIN indexes let us filter exercises by primary/secondary muscle with
-- `WHERE primary_muscles @> ARRAY['piernas']` in O(log n).
CREATE INDEX idx_exercises_primary_muscles   ON exercises USING GIN (primary_muscles);
CREATE INDEX idx_exercises_secondary_muscles ON exercises USING GIN (secondary_muscles);

CREATE TABLE routines (
    id          VARCHAR(32)  PRIMARY KEY,
    user_id     VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_by  VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(120) NOT NULL,
    description TEXT,
    days        JSONB,
    exercises   JSONB,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE planifications (
    id          VARCHAR(32)  PRIMARY KEY,
    athlete_id  VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_by  VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(120) NOT NULL,
    weeks       INTEGER      NOT NULL DEFAULT 4,
    week_days   JSONB,
    -- Athletes only see 'published' plans (migrations/2026-10-26_planification_status.sql).
    status      VARCHAR(16)  NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    -- Set when the trainer archives the plan by hand (migrations/2026-11-09_planification_archived.sql).
    archived_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
    id           VARCHAR(32)  PRIMARY KEY,
    user_id      VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    routine_id   VARCHAR(32)  REFERENCES routines(id) ON DELETE SET NULL,
    routine_name VARCHAR(120),
    date         DATE         NOT NULL,
    duration     INTEGER,
    notes        TEXT,
    intensity    SMALLINT     NOT NULL DEFAULT 2,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_user_date ON sessions (user_id, date);

CREATE TABLE session_logs (
    id          BIGSERIAL    PRIMARY KEY,
    athlete_id  VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id     VARCHAR(32)  NOT NULL REFERENCES planifications(id) ON DELETE CASCADE,
    week        INTEGER      NOT NULL,
    day_number  INTEGER      NOT NULL,
    payload     JSONB,
    -- Trainer review state lives outside `payload` because the athlete's save
    -- upsert overwrites the whole payload (see migrations/2026-10-08_session_log_review.sql).
    reviewed_at     TIMESTAMPTZ,
    trainer_comment TEXT,
    -- Per-exercise coach feedback { position: {comment, exerciseId, name, updatedAt} } (migrations/2026-11-05_exercise_feedback.sql).
    exercise_feedback JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_athlete_plan_week_day UNIQUE (athlete_id, plan_id, week, day_number)
);

-- Keep session_logs.updated_at fresh on every UPDATE (Postgres has no
-- ON UPDATE clause like MySQL).
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_session_logs_updated_at
    BEFORE UPDATE ON session_logs
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- Notification centre + chat (migrations/2026-10-08_notifications_chat.sql).
-- notifications holds UNREAD rows only (reading = delete); the partial unique
-- index on dedupe_key collapses repeated events into one entry per user.
CREATE TABLE notifications (
    id          BIGSERIAL    PRIMARY KEY,
    user_id     VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(32)  NOT NULL,
    title       VARCHAR(160) NOT NULL,
    body        TEXT,
    data        JSONB        NOT NULL DEFAULT '{}'::jsonb,
    dedupe_key  VARCHAR(120),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_created
    ON notifications (user_id, created_at DESC);
CREATE UNIQUE INDEX uq_notifications_dedupe
    ON notifications (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL;

CREATE TABLE messages (
    id            BIGSERIAL    PRIMARY KEY,
    sender_id     VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id  VARCHAR(32)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body          TEXT         NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    read_at       TIMESTAMPTZ
);

CREATE INDEX idx_messages_recipient_unread
    ON messages (recipient_id, read_at);
CREATE INDEX idx_messages_pair
    ON messages (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id), id);

-- Lock down PostgREST exposure on Supabase. The backend runs as the postgres
-- superuser and bypasses RLS, so app behaviour is unchanged. Without policies,
-- anon/authenticated PostgREST requests get a default deny.
ALTER TABLE users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises      ENABLE ROW LEVEL SECURITY;
ALTER TABLE routines       ENABLE ROW LEVEL SECURITY;
ALTER TABLE planifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_logs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications  ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages       ENABLE ROW LEVEL SECURITY;
ALTER TABLE athlete_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE athlete_professionals ENABLE ROW LEVEL SECURITY;
