// Zod schemas for login, the two signups, the profile update and the coach's
// invitation, used by validate() in the auth, user and athlete routes.
import { z } from 'zod';

const email = z.string({ error: 'Email inválido.' }).trim().min(1, 'Email inválido.').max(255, 'Email inválido.').email('Email inválido.');
const name  = z.string({ error: 'El nombre es requerido (máx 120 caracteres).' }).trim().min(1, 'El nombre es requerido (máx 120 caracteres).').max(120, 'El nombre es requerido (máx 120 caracteres).');
const USERNAME_MSG = 'El usuario debe tener de 3 a 30 caracteres: letras, números, punto, guion o guion bajo.';
// Stored lowercase. No '@', so a login/invite value is unambiguously email or username.
const username = z.string({ error: USERNAME_MSG }).trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/, USERNAME_MSG);
const newPassword = z.string({ error: 'La contraseña debe tener entre 8 y 72 caracteres.' }).min(8, 'La contraseña debe tener entre 8 y 72 caracteres.').max(72, 'La contraseña debe tener entre 8 y 72 caracteres.');

export const loginSchema = z.object({
    // `email` also accepts a username (key kept for compatibility).
    email:    z.string({ error: 'Email y contraseña son requeridos.' }).trim().min(1, 'Email y contraseña son requeridos.'),
    password: z.string({ error: 'Email y contraseña son requeridos.' }).min(1, 'Email y contraseña son requeridos.'),
});

// Athlete self-signup (POST /api/auth/register). `role` is never read from the
// body: this endpoint can only create athletes (z.strictObject rejects any extra
// key such as role/trainerId/plan).
export const registerSchema = z.strictObject({
    name,
    email,
    username,
    password: newPassword,
});

// Coach signup (POST /api/auth/register-coach). Strict, so role/other keys are
// rejected.
export const registerCoachSchema = z.strictObject({
    name,
    email,
    username,
    password: newPassword,
});

export const updateMeSchema = z.object({
    name,
    email,
    username: username.optional(), // omitted = keep the current one
    avatar: z.string().trim().max(8, 'Avatar inválido (máx 8 caracteres).').optional().default(''),
});

// PATCH /api/users/me/password. The confirmation field is checked in the UI only;
// the server needs the current password (re-authentication) and the new one.
export const changePasswordSchema = z.strictObject({
    currentPassword: z.string({ error: 'Ingresá tu contraseña actual.' }).min(1, 'Ingresá tu contraseña actual.').max(72, 'La contraseña actual no es correcta.'),
    newPassword,
}).refine(d => d.currentPassword !== d.newPassword, {
    message: 'La nueva contraseña debe ser distinta de la actual.',
    path: ['newPassword'],
});

// POST /api/athletes/invites: one field, an email or a username.
export const inviteSchema = z.object({
    identifier: z.string({ error: 'Ingresá un email o un usuario.' }).trim().min(1, 'Ingresá un email o un usuario.').max(255, 'Dato demasiado largo.'),
});
