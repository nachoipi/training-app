// User data layer. Queries the `users` table for the auth, athletes, and
// profile flows. All write paths go through here so the controllers stay free
// of raw SQL. Also owns the athlete <-> professional link
// (`athlete_professionals`, many-to-many): the helpers below are the single
// source of truth for "is this athlete mine?" and are read from the DB per
// request (the JWT does not carry it). Only status = 'active' grants access.
import { query } from '../config/db.js';

// SQL subquery: ids of the athletes actively linked to the professional bound
// to placeholder `$n`. Shared by every model that scopes trainer reads.
export const linkedAthletesSql = (n) =>
    `(SELECT athlete_id FROM athlete_professionals WHERE professional_id = $${n} AND status = 'active')`;

export const UserModel = {
    findAll: async () => {
        return query(
            `SELECT id, email, role, name, avatar, created_at AS "createdAt"
               FROM users
              ORDER BY name`
        );
    },

    // Includes password_hash for the login flow (bcrypt compare in the controller).
    findByEmail: async (email) => {
        const rows = await query(
            `SELECT id, email, password_hash, role, name, avatar
               FROM users
              WHERE LOWER(email) = LOWER($1)
              LIMIT 1`,
            [String(email).trim()]
        );
        return rows[0] || null;
    },

    findById: async (id) => {
        const rows = await query(
            `SELECT id, email, role, name, avatar, created_at AS "createdAt"
               FROM users
              WHERE id = $1
              LIMIT 1`,
            [id]
        );
        return rows[0] || null;
    },

    // Used by the profile-update controller to return a clean 409 instead of
    // letting the UNIQUE constraint surface as a raw PG 23505 error. The
    // excludeId arg lets the caller skip the user's own row when validating
    // an unchanged email.
    existsEmail: async (email, excludeId) => {
        const rows = await query(
            `SELECT 1
               FROM users
              WHERE LOWER(email) = LOWER($1)
                AND id <> $2
              LIMIT 1`,
            [String(email).trim(), excludeId]
        );
        return rows.length > 0;
    },

    // Updates the three user-editable profile fields and returns the canonical
    // row so the controller can echo it back (and re-issue the JWT with fresh
    // claims). Never touches password_hash or role — those have separate flows.
    updateProfile: async (id, { name, email, avatar }) => {
        const rows = await query(
            `UPDATE users
                SET name   = $2,
                    email  = $3,
                    avatar = $4
              WHERE id = $1
              RETURNING id, email, role, name, avatar`,
            [id, name, email, avatar]
        );
        return rows[0] || null;
    },

    // Only the athletes actively linked to this trainer.
    findAthletes: async (trainerId) => {
        return query(
            `SELECT u.id,
                    u.name,
                    u.email,
                    u.avatar,
                    COUNT(DISTINCT s.id)            AS sessions,
                    COUNT(DISTINCT r.id)            AS routines,
                    TO_CHAR(MAX(s.date), 'YYYY-MM-DD') AS "lastSession"
               FROM users u
               LEFT JOIN sessions s ON s.user_id = u.id
               LEFT JOIN routines r ON r.user_id = u.id
              WHERE u.role = 'athlete' AND u.id IN ${linkedAthletesSql(1)}
              GROUP BY u.id, u.name, u.email, u.avatar
              ORDER BY u.name`,
            [trainerId]
        ).then((rows) =>
            rows.map((r) => ({
                ...r,
                sessions: Number(r.sessions),
                routines: Number(r.routines),
            }))
        );
    },

    // True when `athleteId` is an athlete actively linked to `trainerId`.
    // Controllers answer 404 (never 403) on false so foreign ids cannot be probed.
    ownsAthlete: async (trainerId, athleteId) => {
        if (!trainerId || !athleteId) return false;
        const rows = await query(
            `SELECT 1 FROM athlete_professionals
              WHERE athlete_id = $1 AND professional_id = $2 AND status = 'active' LIMIT 1`,
            [String(athleteId), trainerId]
        );
        return rows.length > 0;
    },

    // The athlete's active professionals (coaches, later nutritionists), for
    // chat and the athlete-side UI. Empty for a free athlete.
    professionalsOf: (athleteId) => query(
        `SELECT u.id, u.name, u.avatar, ap.kind
           FROM athlete_professionals ap
           JOIN users u ON u.id = ap.professional_id
          WHERE ap.athlete_id = $1 AND ap.status = 'active'
          ORDER BY ap.created_at, u.name`,
        [athleteId]
    ),

    // False for a "free" athlete: no active professional at all.
    hasCoach: async (athleteId) => {
        const rows = await query(
            `SELECT 1 FROM athlete_professionals WHERE athlete_id = $1 AND status = 'active' LIMIT 1`,
            [athleteId]
        );
        return rows.length > 0;
    },

    // Creates (or re-activates) an active coach link. `db` is the pool helper
    // or a transaction client (anything with `.query`). Idempotent.
    addCoachLink: async (athleteId, trainerId, db = null) => {
        const sql = `INSERT INTO athlete_professionals (athlete_id, professional_id, kind, status)
                     VALUES ($1, $2, 'coach', 'active')
                     ON CONFLICT (athlete_id, professional_id) DO UPDATE SET status = 'active'`;
        if (db) await db.query(sql, [athleteId, trainerId]);
        else await query(sql, [athleteId, trainerId]);
    },

    // Links an EXISTING athlete that has no active professional yet (same rule
    // as before the multi-coach change: adding a coach to an athlete who already
    // works with someone needs the athlete's consent, i.e. an invite link).
    // Returns null when the email is unknown, not an athlete, or already linked
    // (callers must not reveal which).
    linkAthleteByEmail: async (trainerId, email) => {
        const rows = await query(
            `INSERT INTO athlete_professionals (athlete_id, professional_id, kind, status)
             SELECT u.id, $1, 'coach', 'active'
               FROM users u
              WHERE LOWER(u.email) = LOWER($2) AND u.role = 'athlete'
                AND NOT EXISTS (SELECT 1 FROM athlete_professionals ap
                                 WHERE ap.athlete_id = u.id AND ap.status = 'active')
             ON CONFLICT (athlete_id, professional_id) DO NOTHING
             RETURNING athlete_id`,
            [trainerId, String(email).trim()]
        );
        if (!rows[0]) return null;
        const athlete = await query(`SELECT id, name, email, avatar FROM users WHERE id = $1`, [rows[0].athlete_id]);
        return athlete[0] || null;
    },
};
