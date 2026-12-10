import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { login, register } from '../controllers/auth.controller.js';
import { validateRequest } from '../middleware/validate-request.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});
const passwordSchema = z.string()
  .min(8)
  .max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 bytes');
const registerSchema = {
  body: z.object({
    name: z.string().trim().min(1).max(80),
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    password: passwordSchema
  }).strict()
};
const loginSchema = {
  body: z.object({
    email: z.string().trim().email().transform((value) => value.toLowerCase()),
    password: z.string().min(1).max(72)
  }).strict()
};

router.post('/register', authLimiter, validateRequest(registerSchema), register);
router.post('/login', authLimiter, validateRequest(loginSchema), login);

export default router;
