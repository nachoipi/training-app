import { z } from 'zod';

const email = z.string({ error: 'Email inválido.' }).trim().min(1, 'Email inválido.').max(255, 'Email inválido.').email('Email inválido.');
const name  = z.string({ error: 'El nombre es requerido (máx 120 caracteres).' }).trim().min(1, 'El nombre es requerido (máx 120 caracteres).').max(120, 'El nombre es requerido (máx 120 caracteres).');
const newPassword = z.string({ error: 'La contraseña debe tener entre 8 y 72 caracteres.' }).min(8, 'La contraseña debe tener entre 8 y 72 caracteres.').max(72, 'La contraseña debe tener entre 8 y 72 caracteres.');

export const loginSchema = z.object({
    email:    z.string({ error: 'Email y contraseña son requeridos.' }).trim().min(1, 'Email y contraseña son requeridos.'),
    password: z.string({ error: 'Email y contraseña son requeridos.' }).min(1, 'Email y contraseña son requeridos.'),
});

// Athlete self-signup (POST /api/auth/register). Two modes, decided by `token`:
//   - no token  -> free athlete (no coach: catalog + own routines, read-only exercises)
//   - token     -> invited athlete, linked to the inviting coach (full plan/sessions)
// `role` is never read from the body: this endpoint can only create athletes
// (z.strictObject rejects any extra key such as role/trainerId/plan).
export const registerSchema = z.strictObject({
    name,
    email,
    password: newPassword,
    token: z.string().trim().min(1, 'La invitación no es válida o ya venció.').optional(),
});

// Invite-only variant used by POST /api/auth/register-athlete (token required).
export const registerAthleteSchema = registerSchema.required({ token: true });

export const updateMeSchema = z.object({
    name,
    email,
    avatar: z.string().trim().max(8, 'Avatar inválido (máx 8 caracteres).').optional().default(''),
});
