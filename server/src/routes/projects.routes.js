import { Router } from 'express';
import { z } from 'zod';
import { createProject } from '../controllers/project.controller.js';
import { requireAuth } from '../middleware/require-auth.js';
import { validateRequest } from '../middleware/validate-request.js';

const router = Router();
const createSchema = {
  body: z.object({
    organizationId: z.string().uuid(),
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional()
  }).strict()
};

router.post('/', requireAuth, validateRequest(createSchema), createProject);

export default router;
