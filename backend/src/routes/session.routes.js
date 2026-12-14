// /api/sessions ("Registro"): list, add and delete free-form training entries.
import { Router } from 'express';
import { getSessions, createSession, deleteSession } from '../controllers/session.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';
import { requireCoach } from '../middlewares/coach.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { createSessionSchema } from '../schemas/session.schemas.js';

const router = Router();

router.use(requireAuth);
// Free athletes (no coach) have no plans, sessions or Registro.
router.use(requireCoach);
router.get('/',       getSessions);
router.post('/',      validate(createSessionSchema), createSession);
router.delete('/:id', deleteSession);

export default router;
