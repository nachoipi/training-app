// User-self controller. Owns PATCH /api/users/me — updates the authenticated
// user's own profile fields (name, email, username, avatar). Password changes and
// session issuance live in auth.controller.js; this file deliberately re-uses
// createToken so an email/name/avatar update produces a fresh JWT with
// up-to-date claims (Option 2 in the plan).
import { UserModel } from '../models/user.model.js';
import { createToken } from '../services/auth.service.js';

// PATCH /api/users/me — update name/email/avatar for the caller. We pull only
// the three editable fields from the body (never role/password/id) as a
// mass-assignment guard, validate them locally, then pre-check email
// uniqueness so we can return a clean 409 instead of a raw Postgres error.
// On success we re-issue the JWT so the embedded claims (name/email/avatar
// read elsewhere as req.user.*) stay in sync with the DB without forcing a
// re-login.
export const updateMe = async (req, res, next) => {
    try {
        // Body already validated/trimmed by validate(updateMeSchema).
        const { name, email, username, avatar } = req.body;

        if (await UserModel.existsEmail(email, req.user.userId)) {
            return res.status(409).json({ error: 'Ese email ya está en uso.' });
        }

        if (username && await UserModel.existsUsername(username, req.user.userId)) {
            return res.status(409).json({ error: 'Ese usuario ya está en uso.' });
        }

        const updated = await UserModel.updateProfile(req.user.userId, { name, email, username, avatar });
        if (!updated) return res.status(404).json({ error: 'Usuario no encontrado.' });

        // Re-issue the token so subsequent requests see the new name/email/avatar
        // in req.user (the middleware reads them straight from the decoded JWT).
        const token = createToken(updated);

        res.json({ user: updated, token });
    } catch (err) { next(err); }
};
