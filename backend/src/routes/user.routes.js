// Self-user routes. Mounted at /api/users in app.js; covers actions a logged-in
// user performs on their own record (currently just profile editing). Athlete
// listings live in athlete.routes.js, login/logout in auth.routes.js. The
// password change is rate limited because it checks the current password.
import { Router } from 'express';
import { updateMe, changePassword } from '../controllers/user.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { updateMeSchema, changePasswordSchema } from '../schemas/auth.schemas.js';

const router = Router();

router.patch('/me', requireAuth, validate(updateMeSchema), updateMe);

// Max 5 attempts per 15 minutes per IP: the endpoint is a password oracle.
const passwordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5 });
router.patch('/me/password', requireAuth, passwordLimiter, validate(changePasswordSchema), changePassword);

export default router;
