import { Router } from 'express';
import {
    getPlanifications, createPlanification, updatePlanification, publishPlanification, archivePlanification, deletePlanification,
} from '../controllers/planification.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { requireCoach } from '../middlewares/coach.middleware.js';

const router = Router();

router.use(requireAuth);
// Free athletes (no coach) have no plans, sessions or Registro.
router.use(requireCoach);
router.get('/',       getPlanifications);
router.post('/',      requireRole('trainer'), createPlanification);
router.put('/:id',    requireRole('trainer'), updatePlanification);
router.patch('/:id/publish', requireRole('trainer'), publishPlanification);
router.patch('/:id/archive', requireRole('trainer'), archivePlanification);
router.delete('/:id', requireRole('trainer'), deletePlanification);

export default router;
