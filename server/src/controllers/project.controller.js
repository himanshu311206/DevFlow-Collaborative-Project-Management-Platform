import { prisma } from '../config/database.js';
import { createProjectService } from '../services/project.service.js';

const projectService = createProjectService({ db: prisma });

export async function createProject(req, res, next) {
  try {
    const data = await projectService.createForUser(req.user.id, req.validated.body);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
}
