// Auth handlers: login, session info/logout, signup (free athlete, invited
// athlete, coach signup).
import bcrypt from 'bcryptjs';
import { UserModel } from '../models/user.model.js';
import { InviteModel } from '../models/invite.model.js';
import { notifyCoachInvite } from '../services/notify.service.js';
import { transaction } from '../config/db.js';
import { createToken, uid } from '../services/auth.service.js';

// Bell entry for each invitation that was waiting for a brand-new account.
const notifyWaiting = async (athleteId, invites) => {
    for (const i of invites) await notifyCoachInvite({ athleteId, trainerName: i.trainerName, inviteId: i.id });
};

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await UserModel.findByLogin(email);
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
                username: user.username,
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
        // username is read from the DB (not a JWT claim).
        const row = await UserModel.findById(req.user.userId);
        res.json({ user: { ...req.user, username: row?.username }, hasCoach });
    } catch (err) { next(err); }
};

export const logout = async (req, res) => {
    res.json({ message: 'Sesión cerrada correctamente.' });
};

const EMAIL_TAKEN = 'Ese email ya está en uso.';
const USERNAME_TAKEN = 'Ese usuario ya está en uso.';
// Which unique constraint lost a race.
const takenMessage = (err) => (/username/.test(err.constraint || '') ? USERNAME_TAKEN : EMAIL_TAKEN);

// Creates an account. `role` is chosen by the caller handler,
// never by the request body. Answers 201 with a session, like login.
const createAccount = async (res, { name, email, username, password }, role) => {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await transaction(async (client) => {
        const dup = await client.query(`SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)`, [email]);
        if (dup.rowCount) return { error: EMAIL_TAKEN };
        const taken = await client.query(`SELECT 1 FROM users WHERE username = $1`, [username]);
        if (taken.rowCount) return { error: USERNAME_TAKEN };
        const id = uid();
        const created = await client.query(
            `INSERT INTO users (id, email, password_hash, role, name, avatar, username)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, email, role, name, username, avatar`,
            [id, email, passwordHash, role, name, name[0].toUpperCase(), username]);
        // A coach may have invited this email before the account existed.
        const waiting = role === 'athlete' ? await InviteModel.attachByEmail(client, id, email) : [];
        return { user: created.rows[0], waiting };
    }).catch((err) => {
        if (err.code === '23505') return { error: takenMessage(err) }; // lost a race
        throw err;
    });
    if (result.error) return res.status(409).json({ error: result.error });
    await notifyWaiting(result.user.id, result.waiting);
    res.status(201).json({ token: createToken(result.user), user: result.user });
};

// POST /api/auth/register (public): athletes only. Invitations are answered
// afterwards, inside the app.
export const register = async (req, res, next) => {
    try {
        await createAccount(res, req.body, 'athlete');
    } catch (err) { next(err); }
};

// POST /api/auth/register-coach (public): open signup, linked from the Login
// trainer tab. The route's rate limit is its only gate.
export const registerCoach = async (req, res, next) => {
    try {
        await createAccount(res, req.body, 'trainer');
    } catch (err) { next(err); }
};
