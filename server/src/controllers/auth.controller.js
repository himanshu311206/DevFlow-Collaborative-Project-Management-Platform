import { prisma } from '../config/database.js';
import { createAuthService } from '../services/auth.service.js';

const authService = createAuthService({ db: prisma });

async function respondWithSession(operation, statusCode, req, res, next) {
  try {
    const data = await operation(req.validated.body);
    return res.status(statusCode).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
}

export function register(req, res, next) {
  return respondWithSession((body) => authService.register(body), 201, req, res, next);
}

export function login(req, res, next) {
  return respondWithSession((body) => authService.login(body), 200, req, res, next);
}
