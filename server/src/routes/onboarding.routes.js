import { Router } from 'express';
import { z } from 'zod';
import { getOnboarding, updateOnboarding } from '../controllers/onboarding.controller.js';
import { requireAuth } from '../middleware/require-auth.js';
import { validateRequest } from '../middleware/validate-request.js';

const router = Router();
const updateSchema = {
  body: z.object({ dismissed: z.boolean() }).strict()
};

router.use(requireAuth);
router.get('/', getOnboarding);
router.patch('/', validateRequest(updateSchema), updateOnboarding);

export default router;
