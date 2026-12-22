// /api/invitations - athlete-only: coach invitations waiting for an answer.
import { Router } from 'express';
import { listInvitations, acceptInvitation, rejectInvitation } from '../controllers/invitation.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(requireAuth, requireRole('athlete'));
router.get('/',            listInvitations);
router.post('/:id/accept', acceptInvitation);
router.post('/:id/reject', rejectInvitation);

export default router;
