// An existing athlete answering a coach's invitation (/api/invitations/:id/...).
// Accepting creates the active coach link; a failure leaves the invite untouched.
import { UserModel } from '../models/user.model.js';
import { InviteModel } from '../models/invite.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { transaction } from '../config/db.js';
import { notifyInviteAnswer } from './notify.service.js';

const fail = (status, message) => Object.assign(new Error(message), { rollback: [status, message] });

// Returns { trainerName } or { error: [status, message] }.
export async function respondToInvite({ userId, id, accept }) {
    const me = await UserModel.findById(userId);
    if (!me || me.role !== 'athlete') return { error: [403, 'Solo un atleta puede responder una invitación.'] };

    const result = await transaction(async (client) => {
        const invite = await InviteModel.claim(client, id, accept);
        // Only the invited account may answer.
        if (!invite || invite.athleteId !== me.id) throw fail(404, 'La invitación no es válida o ya venció.');
        if (accept) {
            const linked = await client.query(
                `SELECT 1 FROM athlete_professionals
                  WHERE athlete_id = $1 AND professional_id = $2 AND status = 'active'`, [me.id, invite.trainerId]);
            if (linked.rowCount) throw fail(409, 'Ya trabajás con este entrenador.');
            await UserModel.addCoachLink(me.id, invite.trainerId, client);
            await InviteModel.markUsedBy(client, invite.id, me.id);
        }
        const trainer = await client.query(`SELECT name FROM users WHERE id = $1`, [invite.trainerId]);
        return { inviteId: invite.id, trainerId: invite.trainerId, trainerName: trainer.rows[0]?.name ?? '' };
    }).catch((err) => {
        if (err.rollback) return { error: err.rollback };
        throw err;
    });
    if (result.error) return result;

    // Best effort: the athlete's "you were invited" notification is now stale.
    await NotificationModel.removeByKey(userId, `invite:${result.inviteId}`).catch(() => {});
    await notifyInviteAnswer({ trainerId: result.trainerId, athleteName: me.name, accepted: accept });
    return { trainerName: result.trainerName };
}
