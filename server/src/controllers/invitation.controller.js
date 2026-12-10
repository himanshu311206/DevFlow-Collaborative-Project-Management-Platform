import { prisma } from '../config/database.js';
import { createInvitationService } from '../services/invitation.service.js';

const invitationService = createInvitationService({ db: prisma });

export async function acceptInvitation(req, res, next) {
  try {
    const data = await invitationService.acceptForUser(
      req.user.id,
      req.user.email,
      req.validated.body.token
    );
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
}
