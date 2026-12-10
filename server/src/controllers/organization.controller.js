import { prisma } from '../config/database.js';
import { createInvitationService } from '../services/invitation.service.js';
import { createOrganizationService, getOrganization, updateOrganization } from '../services/organization.service.js';
import { sendSuccess } from '../utils/api-response.js';

const organizationService = createOrganizationService(prisma);
const invitationService = createInvitationService({ db: prisma });

export async function listOrganizations(req, res, next) {
  try { return sendSuccess(res, { data: await organizationService.listForUser(req.user.id) }); } catch (error) { return next(error); }
}
export async function createOrganization(req, res, next) {
  try { return sendSuccess(res, { statusCode: 201, data: await organizationService.createForUser(req.user.id, req.validated.body.name) }); } catch (error) { return next(error); }
}
export async function inviteTeammate(req, res, next) {
  try {
    const data = await invitationService.createForUser(req.user.id, req.validated.params.organizationId, req.validated.body.email);
    return sendSuccess(res, { statusCode: 201, data });
  } catch (error) { return next(error); }
}
export function createOrganizationController(service = { getOrganization, updateOrganization }) {
  return {
    async get(req, res, next) {
      try {
        const organization = await service.getOrganization({ organizationId: req.validated.params.organizationId, userId: req.user.id });
        return sendSuccess(res, { message: 'Organization fetched successfully', data: { organization } });
      } catch (error) { return next(error); }
    },
    async update(req, res, next) {
      try {
        const organization = await service.updateOrganization({ organizationId: req.validated.params.organizationId, userId: req.user.id, payload: req.validated.body });
        return sendSuccess(res, { message: 'Organization updated successfully', data: { organization } });
      } catch (error) { return next(error); }
    },
  };
}
export const organizationController = createOrganizationController();
