import { Router } from 'express';
import { login, me, logout, getInvite, registerAthlete, acceptInvite, register, registerCoach } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { loginSchema, registerAthleteSchema, registerSchema, registerCoachSchema } from '../schemas/auth.schemas.js';

const router = Router();

// Credential-stuffing guard: max 10 attempts per minute per IP.
const loginLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });

router.post('/login',  loginLimiter, validate(loginSchema), login);
router.get('/me',      requireAuth, me);
router.post('/logout', logout);

// Public invite flow, rate-limited per IP (token lookup is cheap to brute-force
// otherwise; the signup route also runs bcrypt).
const inviteLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
router.get('/invite/:token',     inviteLimiter, getInvite);
router.post('/register-athlete', inviteLimiter, validate(registerAthleteSchema), registerAthlete);
// Existing (logged-in) athlete accepts a coach's invitation -> adds that coach.
router.post('/invite/:token/accept', inviteLimiter, requireAuth, acceptInvite);

// Open athlete signup (free or invited): max 10 per minute per IP.
router.post('/register', rateLimit({ windowMs: 60 * 1000, max: 10 }), validate(registerSchema), register);
// Coach signup is guarded by a shared code; tighter limit against guessing.
router.post('/register-coach', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), validate(registerCoachSchema), registerCoach);

export default router;
