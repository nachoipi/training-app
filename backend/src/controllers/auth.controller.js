// Auth handlers: login, session info/logout, signup (free athlete, invited
// athlete, code-protected coach signup) and the invite flow.
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { UserModel } from '../models/user.model.js';
import { InviteModel } from '../models/invite.model.js';
import { transaction } from '../config/db.js';
import { TRAINER_SIGNUP_CODE } from '../config/env.js';
import { createToken, uid } from '../services/auth.service.js';

const INVALID_INVITE = 'La invitación no es válida o ya venció.';

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await UserModel.findByEmail(email);
        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return res.status(401).json({ error: 'Credenciales incorrectas. Verificá tus datos.' });
        }
        const token = createToken(user);
        res.json({
            token,
            user: {
                id:     user.id,
                name:   user.name,
                email:  user.email,
                role:   user.role,
                avatar: user.avatar,
            },
        });
    } catch (err) { next(err); }
};

// `hasCoach` tells the UI whether to show the coach-only sections (always true
// for trainers). Read from the DB: the JWT does not carry it.
export const me = async (req, res, next) => {
    try {
        const hasCoach = req.user.role !== 'athlete' || await UserModel.hasCoach(req.user.userId);
        res.json({ user: req.user, hasCoach });
    } catch (err) { next(err); }
};

export const logout = async (req, res) => {
    res.json({ message: 'Sesión cerrada correctamente.' });
};

// GET /api/auth/invite/:token (public) - lets the signup page validate the link
// and show who invited the athlete. Same 404 for unknown / used / expired /
// revoked so a token's state can't be probed.
export const getInvite = async (req, res, next) => {
    try {
        const invite = await InviteModel.findValid(req.params.token);
        if (!invite) return res.status(404).json({ error: INVALID_INVITE });
        res.json({ trainerName: invite.trainerName, name: invite.name, email: invite.email });
    } catch (err) { next(err); }
};

// POST /api/auth/register-athlete { token, name, email, password } (public).
// Claims the invite, creates the athlete already linked to the inviting trainer
// and returns a session like login. One transaction: if anything fails (e.g.
// the email is taken) the invite is NOT consumed.
export const registerAthlete = async (req, res, next) => {
    try {
        // Body already validated/trimmed by validate(registerAthleteSchema).
        const { token, name, email, password } = req.body;

        const passwordHash = await bcrypt.hash(password, 10);
        const result = await transaction(async (client) => {
            const invite = await InviteModel.claim(client, token);
            if (!invite) return { error: [400, INVALID_INVITE] };
            // An invite created for a specific email can only be used with it.
            if (invite.email && invite.email.toLowerCase() !== email.toLowerCase()) {
                throw Object.assign(new Error('email-mismatch'), { rollback: [400, 'Esta invitación es para otro email.'] });
            }
            const dup = await client.query(`SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)`, [email]);
            if (dup.rowCount) throw Object.assign(new Error('dup'), { rollback: [409, 'Ese email ya está en uso.'] });
            const id = uid();
            const created = await client.query(
                `INSERT INTO users (id, email, password_hash, role, name, avatar)
                 VALUES ($1, $2, $3, 'athlete', $4, $5)
                 RETURNING id, email, role, name, avatar`,
                [id, email, passwordHash, name, name[0].toUpperCase()]);
            await UserModel.addCoachLink(id, invite.trainerId, client);
            await InviteModel.markUsedBy(client, invite.id, id);
            return { user: created.rows[0] };
        }).catch((err) => {
            if (err.rollback) return { error: err.rollback };
            if (err.code === '23505') return { error: [409, 'Ese email ya está en uso.'] };
            throw err;
        });

        if (result.error) return res.status(result.error[0]).json({ error: result.error[1] });
        res.status(201).json({ token: createToken(result.user), user: result.user });
    } catch (err) { next(err); }
};

// POST /api/auth/invite/:token/accept (logged-in athlete). An athlete who
// already has an account (free, or working with another coach) accepts a
// coach's invitation: one transaction claims the invite and creates the active
// coach link. If anything fails the invite is NOT consumed.
export const acceptInvite = async (req, res, next) => {
    try {
        const me = await UserModel.findById(req.user.userId);
        if (!me || me.role !== 'athlete') {
            return res.status(403).json({ error: 'Solo un atleta puede aceptar una invitación.' });
        }
        const result = await transaction(async (client) => {
            const invite = await InviteModel.claim(client, req.params.token);
            if (!invite) return { error: [404, INVALID_INVITE] };
            if (invite.email && invite.email.toLowerCase() !== me.email.toLowerCase()) {
                throw Object.assign(new Error('email-mismatch'), { rollback: [400, 'Esta invitación es para otro email.'] });
            }
            const linked = await client.query(
                `SELECT 1 FROM athlete_professionals
                  WHERE athlete_id = $1 AND professional_id = $2 AND status = 'active'`, [me.id, invite.trainerId]);
            if (linked.rowCount) {
                throw Object.assign(new Error('already-linked'), { rollback: [409, 'Ya trabajás con este entrenador.'] });
            }
            await UserModel.addCoachLink(me.id, invite.trainerId, client);
            await InviteModel.markUsedBy(client, invite.id, me.id);
            const trainer = await client.query(`SELECT name FROM users WHERE id = $1`, [invite.trainerId]);
            return { trainerName: trainer.rows[0]?.name ?? '' };
        }).catch((err) => {
            if (err.rollback) return { error: err.rollback };
            throw err;
        });
        if (result.error) return res.status(result.error[0]).json({ error: result.error[1] });
        res.json({ trainerName: result.trainerName });
    } catch (err) { next(err); }
};

const EMAIL_TAKEN = 'Ese email ya está en uso.';

// Creates an account with no invite. `role` is chosen by the caller handler,
// never by the request body. Answers 201 with a session, like login.
const createAccount = async (res, { name, email, password }, role) => {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await transaction(async (client) => {
        const dup = await client.query(`SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)`, [email]);
        if (dup.rowCount) return null;
        const created = await client.query(
            `INSERT INTO users (id, email, password_hash, role, name, avatar)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, email, role, name, avatar`,
            [uid(), email, passwordHash, role, name, name[0].toUpperCase()]);
        return created.rows[0];
    }).catch((err) => {
        if (err.code === '23505') return null; // lost a race on the same email
        throw err;
    });
    if (!result) return res.status(409).json({ error: EMAIL_TAKEN });
    res.status(201).json({ token: createToken(result), user: result });
};

// POST /api/auth/register (public): athletes only. With an invite `token` it is
// the invite flow (linked to that coach); without one it creates a free athlete.
export const register = async (req, res, next) => {
    if (req.body.token) return registerAthlete(req, res, next);
    try {
        await createAccount(res, req.body, 'athlete');
    } catch (err) { next(err); }
};

// Constant-time comparison (hashing first makes both sides the same length).
const sameSecret = (a, b) => crypto.timingSafeEqual(
    crypto.createHash('sha256').update(a).digest(),
    crypto.createHash('sha256').update(b).digest());

// POST /api/auth/register-coach (public): linked from the Login trainer tab; the
// admin hands out TRAINER_SIGNUP_CODE. Disabled (404) when the code is not configured.
export const registerCoach = async (req, res, next) => {
    try {
        if (!TRAINER_SIGNUP_CODE) return res.status(404).json({ error: 'Registro de entrenadores no disponible.' });
        const { code, ...account } = req.body;
        if (!sameSecret(code, TRAINER_SIGNUP_CODE)) return res.status(403).json({ error: 'Código de registro incorrecto.' });
        await createAccount(res, account, 'trainer');
    } catch (err) { next(err); }
};
