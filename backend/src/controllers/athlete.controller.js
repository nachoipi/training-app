// Trainer-side athlete management (all routes are trainer-only, see
// athlete.routes.js): list my athletes, invite one by email or username, and
// list / revoke my invitations.
import { UserModel } from '../models/user.model.js';
import { InviteModel } from '../models/invite.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { notifyCoachInvite } from '../services/notify.service.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getAthletes = async (req, res, next) => {
    try {
        const data = await UserModel.findAthletes(req.user.userId);
        res.json({ data, total: data.length });
    } catch (err) { next(err); }
};

// POST /api/athletes/invites { identifier } -> { message }. An email always answers
// the same way here (the invites list then shows whether it has an account). An unknown username is
// reported so the coach can fix it.
export const createInvite = async (req, res, next) => {
    try {
        const { identifier } = req.body;
        const isEmail = identifier.includes('@') && !identifier.startsWith('@');
        if (isEmail && !EMAIL_RE.test(identifier)) return res.status(400).json({ error: 'Email inválido.' });

        const account = await UserModel.findByLogin(isEmail ? identifier : identifier.replace(/^@/, ''));
        const athlete = account?.role === 'athlete' ? account : null;
        if (!isEmail && !athlete) return res.status(404).json({ error: 'No encontramos ese usuario.' });
        if (athlete && await UserModel.ownsAthlete(req.user.userId, athlete.id)) {
            return res.status(409).json({ error: 'Ya es tu alumno.' });
        }

        const { duplicate, id, replaced } = await InviteModel.create({
            trainerId: req.user.userId,
            email: isEmail ? identifier.toLowerCase() : null,
            athleteId: athlete?.id,
        });
        if (duplicate) {
            return res.status(409).json({ error: 'Ya tiene una invitación pendiente.' });
        }
        for (const old of replaced) {
            if (old.athleteId) await NotificationModel.removeByKey(old.athleteId, `invite:${old.id}`).catch(() => {});
        }
        if (athlete) await notifyCoachInvite({ athleteId: athlete.id, trainerName: req.user.name, inviteId: id });
        res.status(201).json({ message: 'Invitación enviada.' });
    } catch (err) { next(err); }
};

export const listInvites = async (req, res, next) => {
    try {
        res.json({ data: await InviteModel.listForTrainer(req.user.userId) });
    } catch (err) { next(err); }
};

export const revokeInvite = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const removed = Number.isInteger(id) && await InviteModel.revoke(req.user.userId, id);
        if (!removed) return res.status(404).json({ error: 'Invitación no encontrada.' });
        if (removed.athleteId) await NotificationModel.removeByKey(removed.athleteId, `invite:${id}`).catch(() => {});
        res.json({ message: 'Invitación revocada.' });
    } catch (err) { next(err); }
};
