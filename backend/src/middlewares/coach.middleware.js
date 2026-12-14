// Gate for features that need a coach (plans, session logs, Registro, stats).
// A "free" athlete (no active athlete_professionals row) gets 403; trainers and
// coached athletes pass. Read from the DB per request, so accepting an invite
// unlocks access without a new token. Mount after requireAuth.
import { UserModel } from '../models/user.model.js';

export async function requireCoach(req, res, next) {
    try {
        if (req.user.role !== 'athlete') return next();
        if (await UserModel.hasCoach(req.user.userId)) return next();
        return res.status(403).json({ error: 'Necesitás un entrenador para usar esta sección.', code: 'COACH_REQUIRED' });
    } catch (err) { next(err); }
}
