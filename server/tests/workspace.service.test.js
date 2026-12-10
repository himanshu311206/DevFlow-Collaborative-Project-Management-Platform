import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { createInvitationService } from '../src/services/invitation.service.js';
import { createOrganizationService } from '../src/services/organization.service.js';
import { createProjectService } from '../src/services/project.service.js';

const timestamp = new Date('2026-12-10T00:00:00.000Z');

describe('workspace services', () => {
  it('creates an organization and its owner membership atomically', async () => {
    const calls = [];
    const transaction = {
      organization: {
        create: async ({ data }) => {
          calls.push(['organization', data]);
          return { id: 'org-1', name: data.name, slug: data.slug };
        }
      },
      membership: {
        create: async ({ data }) => calls.push(['membership', data])
      }
    };
    const service = createOrganizationService({
      db: { $transaction: async (callback) => callback(transaction) }
    });

    const organization = await service.createForUser('user-1', 'Dev Team');

    assert.equal(organization.id, 'org-1');
    assert.match(organization.slug, /^dev-team-[a-f0-9]{8}$/);
    assert.deepEqual(calls[1][1], { userId: 'user-1', organizationId: 'org-1', role: 'OWNER' });
  });

  it('does not create a project when the user is not a workspace member', async () => {
    let created = false;
    const service = createProjectService({
      db: {
        membership: { findUnique: async () => null },
        project: { create: async () => { created = true; } }
      }
    });

    await assert.rejects(
      service.createForUser('user-1', { organizationId: 'org-1', name: 'Private' }),
      (error) => error.statusCode === 403
    );
    assert.equal(created, false);
  });

  it('stores only a digest for invitation tokens and accepts them for the invited email', async () => {
    let savedInvitation;
    let accepted;
    let membership;
    const organization = { id: 'org-1', name: 'Dev Team', slug: 'dev-team' };
    const transaction = {
      invitation: {
        updateMany: async ({ where }) => {
          accepted = where.id === savedInvitation.id;
          return { count: accepted ? 1 : 0 };
        }
      },
      membership: {
        upsert: async ({ create }) => { membership = create; }
      }
    };
    const db = {
      membership: {
        findUnique: async () => ({ role: 'OWNER' }),
        upsert: async ({ create }) => { membership = create; }
      },
      user: { findUnique: async () => null },
      invitation: {
        findFirst: async () => null,
        create: async ({ data }) => {
          savedInvitation = {
            id: 'invite-1',
            email: data.email,
            expiresAt: data.expiresAt,
            organization,
            ...data
          };
          return {
            id: savedInvitation.id,
            email: savedInvitation.email,
            expiresAt: savedInvitation.expiresAt,
            organization
          };
        },
        findUnique: async ({ where }) =>
          where.tokenHash === savedInvitation.tokenHash
            ? {
                id: savedInvitation.id,
                email: savedInvitation.email,
                organizationId: savedInvitation.organizationId,
                acceptedAt: null,
                expiresAt: savedInvitation.expiresAt,
                organization
              }
            : null
      },
      $transaction: async (callback) => callback(transaction)
    };
    const service = createInvitationService({
      db,
      now: () => timestamp,
      getClientUrl: () => 'https://devflow.example.test'
    });

    const invite = await service.createForUser('user-1', 'org-1', 'NEW@example.test');
    const token = new URL(invite.inviteUrl).searchParams.get('token');
    assert.equal(savedInvitation.email, 'new@example.test');
    assert.equal(savedInvitation.tokenHash, createHash('sha256').update(token).digest('hex'));
    assert.equal(savedInvitation.tokenHash.includes(token), false);

    const joined = await service.acceptForUser('user-2', 'new@example.test', token);
    assert.deepEqual(joined, organization);
    assert.deepEqual(membership, { userId: 'user-2', organizationId: 'org-1' });
    assert.equal(accepted, true);
  });

  it('rejects invitation acceptance for a different account email', async () => {
    const service = createInvitationService({
      db: {
        invitation: {
          findUnique: async () => ({
            id: 'invite-1',
            email: 'invited@example.test',
            organizationId: 'org-1',
            acceptedAt: null,
            expiresAt: new Date(timestamp.getTime() + 60_000),
            organization: { id: 'org-1', name: 'Dev Team', slug: 'dev-team' }
          })
        }
      },
      now: () => timestamp
    });

    await assert.rejects(
      service.acceptForUser('user-1', 'different@example.test', 'a'.repeat(64)),
      (error) => error.statusCode === 403
    );
  });
});
