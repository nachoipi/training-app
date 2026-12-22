// Data layer for `athlete_invites`: single-use coach invitations, for athletes
// with or without an account, answered inside the app. `token_hash` is a leftover of the old
// invite links: still NOT NULL, filled with random data and never read. Used by
// athlete/invitation/auth controllers and services/invite.service.js.
import crypto from 'crypto';
import { query } from '../config/db.js';

const INVITE_TTL_DAYS = 7;

// Still answerable.
const OPEN = `used_at IS NULL AND rejected_at IS NULL AND expires_at > now()`;

export const InviteModel = {
    // One row per invitee: returns { duplicate: true } while this coach already
    // has a pending invite for the person. A rejected or
    // expired one is replaced; `replaced` lists those rows so the caller can drop
    // their notifications.
    create: async ({ trainerId, email, athleteId }) => {
        const same = `trainer_id = $1 AND used_at IS NULL AND (LOWER(email) = LOWER($2) OR athlete_id = $3)`;
        const who = [trainerId, email || null, athleteId || null];
        const pending = await query(`SELECT 1 FROM athlete_invites WHERE ${same} AND ${OPEN} LIMIT 1`, who);
        if (pending.length) return { duplicate: true };
        const replaced = await query(
            `DELETE FROM athlete_invites WHERE ${same} RETURNING id, athlete_id AS "athleteId"`, who);
        const rows = await query(
            `INSERT INTO athlete_invites (trainer_id, token_hash, email, athlete_id, expires_at)
             VALUES ($1, $2, $3, $4, now() + ($5 || ' days')::interval)
             RETURNING id`,
            [trainerId, crypto.randomBytes(32).toString('hex'), email || null, athleteId || null, String(INVITE_TTL_DAYS)]);
        return { id: rows[0].id, replaced };
    },

    // The coach's unanswered, rejected and expired invites (accepted ones show
    // up as athletes). `registered` says whether the invitee has an account, so
    // the coach can tell "waiting for signup" from "waiting for an answer".
    listForTrainer: async (trainerId) => {
        const rows = await query(
            `SELECT i.id, i.expires_at AS "expiresAt",
                    COALESCE(i.email, '@' || u.username) AS label,
                    i.athlete_id IS NOT NULL AS registered,
                    CASE WHEN i.rejected_at IS NOT NULL THEN 'rejected'
                         WHEN i.expires_at <= now() THEN 'expired'
                         ELSE 'pending' END AS status
               FROM athlete_invites i LEFT JOIN users u ON u.id = i.athlete_id
              WHERE i.trainer_id = $1 AND i.used_at IS NULL
              ORDER BY i.created_at DESC`, [trainerId]);
        return rows;
    },

    // Pending invites addressed to an existing account (the athlete's Inicio card).
    listForAthlete: (athleteId) => query(
        `SELECT i.id, u.name AS "trainerName", i.expires_at AS "expiresAt"
           FROM athlete_invites i JOIN users u ON u.id = i.trainer_id
          WHERE i.athlete_id = $1 AND ${OPEN.replace(/(used_at|rejected_at|expires_at)/g, 'i.$1')}
          ORDER BY i.created_at DESC`, [athleteId]),

    // Gives a new account the pending invites sent to its email; it still has to
    // accept each one. Returns [{ id, trainerName }] to notify. Emails are not
    // verified yet (see TODO.html).
    attachByEmail: async (client, athleteId, email) => {
        const res = await client.query(
            `UPDATE athlete_invites SET athlete_id = $1
              WHERE athlete_id IS NULL AND LOWER(email) = LOWER($2) AND ${OPEN}
              RETURNING id, (SELECT name FROM users t WHERE t.id = athlete_invites.trainer_id) AS "trainerName"`,
            [athleteId, email]);
        return res.rows;
    },

    // Only the owning trainer can revoke / clear, and never an accepted one.
    revoke: async (trainerId, id) => {
        const rows = await query(
            `DELETE FROM athlete_invites WHERE id = $1 AND trainer_id = $2 AND used_at IS NULL
             RETURNING id, athlete_id AS "athleteId"`,
            [id, trainerId]);
        return rows[0] || null;
    },

    // Inside a transaction: atomically claims an open invite (the WHERE makes a
    // second concurrent use fail). `accept: false` marks
    // it rejected instead. Returns the row or null.
    claim: async (client, id, accept = true) => {
        const res = await client.query(
            `UPDATE athlete_invites SET ${accept ? 'used_at' : 'rejected_at'} = now()
              WHERE id = $1 AND ${OPEN}
              RETURNING id, trainer_id AS "trainerId", athlete_id AS "athleteId", email`,
            [id]);
        return res.rows[0] || null;
    },

    markUsedBy: (client, id, userId) =>
        client.query(`UPDATE athlete_invites SET used_by = $2 WHERE id = $1`, [id, userId]),
};
