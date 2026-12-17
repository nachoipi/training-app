// Data layer for `session_logs` (one row per athlete + plan + week + day).
// Used by sessionLog.controller.js. The athlete's execution state lives in the
// `payload` JSONB column; the trainer's review state (reviewed_at,
// trainer_comment) lives in its own columns so athlete saves can't erase it.
import { linkedAthletesSql } from './user.model.js';
import { query } from '../config/db.js';

const SELECT = `
    SELECT id,
           athlete_id AS "athleteId",
           plan_id    AS "planId",
           week,
           day_number AS "dayNumber",
           payload,
           reviewed_at     AS "reviewedAt",
           trainer_comment AS "trainerComment",
           exercise_feedback AS "exerciseFeedback",
           updated_at AS "updatedAt"
      FROM session_logs`;

export const SessionLogModel = {
    // Trainers get logs of their linked athletes, and only for plans they
    // created (per-coach isolation); `filterAthleteId` narrows
    // within that set (a foreign id simply yields an empty list).
    findAll: async ({ athleteId, isTrainer, trainerId, filterAthleteId } = {}) => {
        if (isTrainer) {
            return query(
                `${SELECT} WHERE athlete_id IN ${linkedAthletesSql(1)}
                            AND plan_id IN (SELECT id FROM planifications WHERE created_by = $1)
                            AND ($2::varchar IS NULL OR athlete_id = $2)
                  ORDER BY updated_at DESC`,
                [trainerId, filterAthleteId ?? null]);
        }
        return query(`${SELECT} WHERE athlete_id = $1 ORDER BY updated_at DESC`, [athleteId]);
    },

    // Every log of one plan (any athlete row of that plan), used to find which days are already trained.
    listByPlan: (planId) => query(`${SELECT} WHERE plan_id = $1`, [planId]),

    // Current row for a plan/week/day (optionally one athlete), used by the
    // controller to compare state BEFORE a write and notify only on transitions.
    find: async ({ athleteId, planId, week, dayNumber }) => {
        const rows = await query(
            `${SELECT} WHERE plan_id = $1 AND week = $2 AND day_number = $3
                          AND ($4::varchar IS NULL OR athlete_id = $4) LIMIT 1`,
            [planId, week, dayNumber, athleteId ?? null]
        );
        return rows[0] || null;
    },

    // ON CONFLICT only sets `payload`: review columns are deliberately left
    // untouched so re-saving a session never un-reviews it or drops the comment.
    upsert: async (log) => {
        const { athleteId, planId, week, dayNumber, payload } = log;
        const rows = await query(
            `INSERT INTO session_logs (athlete_id, plan_id, week, day_number, payload)
             VALUES ($1, $2, $3, $4, $5::jsonb)
             ON CONFLICT (athlete_id, plan_id, week, day_number)
             DO UPDATE SET payload = EXCLUDED.payload
             RETURNING id, athlete_id AS "athleteId", plan_id AS "planId",
                       week, day_number AS "dayNumber", payload,
                       reviewed_at AS "reviewedAt", trainer_comment AS "trainerComment",
                       exercise_feedback AS "exerciseFeedback",
                       updated_at AS "updatedAt"`,
            [athleteId, planId, week, dayNumber, JSON.stringify(payload ?? {})]
        );
        return rows[0];
    },

    // Deletes an athlete's NOT-completed log (discarding a session in progress). A completed log is
    // never touched here; the controller answers 409 for it by reading the row first.
    removeInProgress: async ({ athleteId, planId, week, dayNumber }) => {
        const rows = await query(
            `DELETE FROM session_logs
              WHERE athlete_id = $1 AND plan_id = $2 AND week = $3 AND day_number = $4
                AND COALESCE((payload->>'completed')::boolean, false) = false
             RETURNING id`,
            [athleteId, planId, week, dayNumber]
        );
        return rows.length > 0;
    },

    // Marks a log as reviewed and stores the trainer's comment. Addressed by the
    // table's natural key (plan + week + day) because the id the frontend sees is
    // the payload's own uid, not this row's BIGSERIAL id. COALESCE keeps the
    // first review time when the trainer later edits the comment. `exerciseFeedback` is the
    // already-merged per-exercise map (undefined = leave as is).
    // `athleteId` (the plan's athlete) pins the row to one athlete.
    review: async ({ athleteId, planId, week, dayNumber, comment, exerciseFeedback, markReviewed = true }) => {
        const rows = await query(
            `UPDATE session_logs
                SET reviewed_at = CASE WHEN $7::boolean THEN COALESCE(reviewed_at, now()) ELSE reviewed_at END,
                    trainer_comment = $4,
                    exercise_feedback = COALESCE($6::jsonb, exercise_feedback)
              WHERE plan_id = $1 AND week = $2 AND day_number = $3 AND athlete_id = $5
             RETURNING id, athlete_id AS "athleteId", plan_id AS "planId",
                       week, day_number AS "dayNumber", payload,
                       reviewed_at AS "reviewedAt", trainer_comment AS "trainerComment",
                       exercise_feedback AS "exerciseFeedback",
                       updated_at AS "updatedAt"`,
            [planId, week, dayNumber, comment, athleteId, exerciseFeedback ? JSON.stringify(exerciseFeedback) : null, markReviewed]
        );
        return rows[0] || null;
    },
};
