import { createHash, randomBytes } from 'node:crypto';

const INVITATION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function createInvitationService({
  db,
  now = () => new Date(),
  getClientUrl = () => process.env.CLIENT_URL || 'http://localhost:5173'
}) {
  async function createForUser(userId, organizationId, rawEmail) {
    const email = rawEmail.trim().toLowerCase();
    const membership = await db.membership.findUnique({
      where: { userId_organizationId: { userId, organizationId } },
      select: { role: true }
    });
    if (!membership) throw httpError('You do not have access to this organization', 403);
    if (!['OWNER', 'ADMIN'].includes(membership.role)) {
      throw httpError('Only organization owners and admins can invite teammates', 403);
    }

    const existingUser = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) {
      const existingMembership = await db.membership.findUnique({
        where: { userId_organizationId: { userId: existingUser.id, organizationId } },
        select: { id: true }
      });
      if (existingMembership) throw httpError('This person is already a member', 409);
    }

    const timestamp = now();
    const pending = await db.invitation.findFirst({
      where: { organizationId, email, acceptedAt: null, expiresAt: { gt: timestamp } },
      select: { id: true }
    });
    if (pending) throw httpError('An active invitation already exists for this email', 409);

    const token = randomBytes(32).toString('hex');
    const invitation = await db.invitation.create({
      data: {
        organizationId,
        invitedById: userId,
        email,
        tokenHash: hashToken(token),
        expiresAt: new Date(timestamp.getTime() + INVITATION_LIFETIME_MS)
      },
      select: { id: true, email: true, expiresAt: true, organization: { select: { name: true } } }
    });
    const inviteUrl = new URL('/invitations/accept', getClientUrl());
    inviteUrl.searchParams.set('token', token);

    return {
      id: invitation.id,
      email: invitation.email,
      organizationName: invitation.organization.name,
      expiresAt: invitation.expiresAt,
      inviteUrl: inviteUrl.toString()
    };
  }

  async function acceptForUser(userId, userEmail, token) {
    const invitation = await db.invitation.findUnique({
      where: { tokenHash: hashToken(token) },
      select: {
        id: true,
        email: true,
        organizationId: true,
        acceptedAt: true,
        expiresAt: true,
        organization: { select: { id: true, name: true, slug: true } }
      }
    });
    if (!invitation || invitation.acceptedAt || invitation.expiresAt <= now()) {
      throw httpError('This invitation is invalid or has expired', 400);
    }
    if (invitation.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw httpError('Sign in with the email address this invitation was sent to', 403);
    }

    return db.$transaction(async (transaction) => {
      const result = await transaction.invitation.updateMany({
        where: { id: invitation.id, acceptedAt: null, expiresAt: { gt: now() } },
        data: { acceptedAt: now() }
      });
      if (result.count !== 1) throw httpError('This invitation is invalid or has expired', 400);

      await transaction.membership.upsert({
        where: {
          userId_organizationId: { userId, organizationId: invitation.organizationId }
        },
        create: { userId, organizationId: invitation.organizationId },
        update: {}
      });
      return invitation.organization;
    });
  }

  return { createForUser, acceptForUser };
}
