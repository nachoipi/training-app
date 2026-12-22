// /api/athletes - trainer-only athlete management (list, invitations). Mounted
// in app.js.
import { Router } from 'express';
import {
    getAthletes, createInvite, listInvites, revokeInvite,
} from '../controllers/athlete.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { inviteSchema } from '../schemas/auth.schemas.js';

const router = Router();

router.use(requireAuth, requireRole('trainer'));
router.get('/',                getAthletes);
router.get('/invites',         listInvites);
// Limited because a username invite reveals whether that username exists.
router.post('/invites',        rateLimit({ windowMs: 60 * 1000, max: 20 }), validate(inviteSchema), createInvite);
router.delete('/invites/:id',  revokeInvite);

export default router;
