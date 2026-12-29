// User-self controller. Owns PATCH /api/users/me (profile fields: name, email,
// username, avatar) and PATCH /api/users/me/password (password change with
// verification of the current one). Login/signup live in auth.controller.js; this file deliberately re-uses
// createToken so an email/name/avatar update produces a fresh JWT with
// up-to-date claims (Option 2 in the plan).
import bcrypt from 'bcryptjs';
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

// PATCH /api/users/me/password — change the caller's password. Re-authenticates
// with the current password first (a stolen session token alone is not enough to
// take over the account) and answers 400, not 401, so the frontend does not
// mistake a typo for an expired session. Existing JWTs stay valid until they
// expire (no token versioning); we re-issue one for this device.
export const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const hash = await UserModel.findPasswordHash(req.user.userId);
        if (!hash) return res.status(404).json({ error: 'Usuario no encontrado.' });

        if (!(await bcrypt.compare(currentPassword, hash))) {
            return res.status(400).json({ error: 'La contraseña actual no es correcta.' });
        }

        await UserModel.updatePassword(req.user.userId, await bcrypt.hash(newPassword, 10));

        const user = await UserModel.findById(req.user.userId);
        res.json({ message: 'Contraseña actualizada.', token: createToken(user) });
    } catch (err) { next(err); }
};
