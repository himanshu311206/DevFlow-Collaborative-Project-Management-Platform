import { Router } from 'express';
import { z } from 'zod';
import {
  createOrganization,
  inviteTeammate,
  listOrganizations
} from '../controllers/organization.controller.js';
import { requireAuth } from '../middleware/require-auth.js';
import { validateRequest } from '../middleware/validate-request.js';

const router = Router();
const createSchema = { body: z.object({ name: z.string().trim().min(1).max(100) }).strict() };
const inviteSchema = {
  params: z.object({ organizationId: z.string().uuid() }),
  body: z.object({ email: z.string().trim().email().max(254) }).strict()
};

router.use(requireAuth);
router.get('/', listOrganizations);
router.post('/', validateRequest(createSchema), createOrganization);
router.post('/:organizationId/invitations', validateRequest(inviteSchema), inviteTeammate);

export default router;
