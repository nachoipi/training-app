import { Router } from 'express';
import { getStats } from '../controllers/stats.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCoach } from '../middlewares/coach.middleware.js';

const router = Router();

router.get('/', requireAuth, requireCoach, getStats);

export default router;
