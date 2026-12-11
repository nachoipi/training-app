import { uid } from '../services/auth.service.js';
import { linkedAthletesSql } from './user.model.js';
import { query } from '../config/db.js';

const SELECT = `
    SELECT id,
           athlete_id AS "athleteId",
           created_by AS "createdBy",
           name,
           weeks,
           week_days  AS "weekDays",
           status,
           archived_at AS "archivedAt",
           created_at AS "createdAt",
           (SELECT u.name FROM users u WHERE u.id = planifications.created_by) AS "coachName"
      FROM planifications`;

export const PlanificationModel = {
    // Trainers only see the plans THEY created, for athletes still actively
    // linked to them (an athlete's other coaches never see these plans).
    findAll: async ({ athleteId, isTrainer, trainerId } = {}) => {
        if (isTrainer) {
            return query(
                `${SELECT} WHERE created_by = $1 AND athlete_id IN ${linkedAthletesSql(1)}
                  ORDER BY created_at DESC`, [trainerId]);
        }
        // Athletes never see drafts.
        return query(`${SELECT} WHERE athlete_id = $1 AND status = 'published' ORDER BY created_at DESC`, [athleteId]);
    },

    findById: async (id) => {
        const rows = await query(`${SELECT} WHERE id = $1 LIMIT 1`, [id]);
        return rows[0] || null;
    },

    create: async ({ athleteId, name, weeks, weekDays, createdBy }) => {
        const rows = await query(
            `INSERT INTO planifications (id, athlete_id, created_by, name, weeks, week_days)
             VALUES ($1, $2, $3, $4, $5, $6::jsonb)
             RETURNING id, athlete_id AS "athleteId", created_by AS "createdBy",
                       name, weeks, week_days AS "weekDays", status,
                       archived_at AS "archivedAt", created_at AS "createdAt"`,
            [uid(), athleteId, createdBy, name, weeks ?? 4, JSON.stringify(weekDays ?? [])]
        );
        return rows[0];
    },

    update: async (id, patch) => {
        const COLUMN = {
            athleteId: 'athlete_id', createdBy: 'created_by',
            name: 'name', weeks: 'weeks', weekDays: 'week_days',
        };
        const sets = [];
        const params = [];
        for (const [key, col] of Object.entries(COLUMN)) {
            if (patch[key] !== undefined) {
                const isJson = key === 'weekDays';
                params.push(isJson ? JSON.stringify(patch[key]) : patch[key]);
                sets.push(`${col} = $${params.length}${isJson ? '::jsonb' : ''}`);
            }
        }
        if (!sets.length) return PlanificationModel.findById(id);

        params.push(id);
        const rows = await query(
            `UPDATE planifications SET ${sets.join(', ')}
              WHERE id = $${params.length}
             RETURNING id, athlete_id AS "athleteId", created_by AS "createdBy",
                       name, weeks, week_days AS "weekDays", status,
                       archived_at AS "archivedAt", created_at AS "createdAt"`,
            params
        );
        return rows[0] || null;
    },

    // draft -> published. Returns the row, or null when the id does not exist.
    publish: async (id) => {
        const rows = await query(
            `UPDATE planifications SET status = 'published'
              WHERE id = $1
             RETURNING id, athlete_id AS "athleteId", created_by AS "createdBy",
                       name, weeks, week_days AS "weekDays", status,
                       archived_at AS "archivedAt", created_at AS "createdAt"`,
            [id]
        );
        return rows[0] || null;
    },

    // Manual archive toggle (trainer side). Returns the row, or null when the id does not exist.
    setArchived: async (id, archived) => {
        const rows = await query(
            `UPDATE planifications SET archived_at = ${archived ? 'COALESCE(archived_at, now())' : 'NULL'}
              WHERE id = $1
             RETURNING id, athlete_id AS "athleteId", created_by AS "createdBy",
                       name, weeks, week_days AS "weekDays", status,
                       archived_at AS "archivedAt", created_at AS "createdAt"`,
            [id]
        );
        return rows[0] || null;
    },

    remove: async (id) => {
        const rows = await query(`DELETE FROM planifications WHERE id = $1 RETURNING id`, [id]);
        return rows.length > 0;
    },
};
