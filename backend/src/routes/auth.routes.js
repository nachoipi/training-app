import { Router } from 'express';
import { login, me, logout, register, registerCoach } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { loginSchema, registerSchema, registerCoachSchema } from '../schemas/auth.schemas.js';

const router = Router();

// Credential-stuffing guard: max 10 attempts per minute per IP.
const loginLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });

router.post('/login',  loginLimiter, validate(loginSchema), login);
router.get('/me',      requireAuth, me);
router.post('/logout', logout);

// Open athlete signup: max 10 per minute per IP.
router.post('/register', rateLimit({ windowMs: 60 * 1000, max: 10 }), validate(registerSchema), register);
// Open coach signup: tighter limit.
router.post('/register-coach', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), validate(registerCoachSchema), registerCoach);

export default router;
