function httpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function createProjectService({ db }) {
  async function createForUser(userId, { organizationId, name, description }) {
    const membership = await db.membership.findUnique({
      where: { userId_organizationId: { userId, organizationId } },
      select: { id: true }
    });
    if (!membership) throw httpError('You do not have access to this organization', 403);

    return db.project.create({
      data: { organizationId, name, description: description || null },
      select: { id: true, organizationId: true, name: true, description: true, createdAt: true }
    });
  }

  return { createForUser };
}
