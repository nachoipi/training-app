// The athlete's side of invitations inside the app (/api/invitations): list the
// pending ones and accept or reject them by id.
import { InviteModel } from '../models/invite.model.js';
import { respondToInvite } from '../services/invite.service.js';

export const listInvitations = async (req, res, next) => {
    try {
        res.json({ data: await InviteModel.listForAthlete(req.user.userId) });
    } catch (err) { next(err); }
};

const answer = (accept) => async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) return res.status(404).json({ error: 'Invitación no encontrada.' });
        const result = await respondToInvite({ userId: req.user.userId, id, accept });
        if (result.error) return res.status(result.error[0]).json({ error: result.error[1] });
        res.json({ trainerName: result.trainerName });
    } catch (err) { next(err); }
};
export const acceptInvitation = answer(true);
export const rejectInvitation = answer(false);
