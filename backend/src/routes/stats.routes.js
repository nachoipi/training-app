// /api/stats: training totals over the last `days` for the caller.
import { Router } from 'express';
import { getStats } from '../controllers/stats.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCoach } from '../middlewares/coach.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { statsQuerySchema } from '../schemas/stats.schemas.js';

const router = Router();

router.get('/', requireAuth, requireCoach, validate(statsQuerySchema, 'query'), getStats);

export default router;
