import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createOnboardingService } from '../src/services/onboarding.service.js';

function createDb({ dismissedAt = null, organizations = [] } = {}) {
  return {
    user: {
      findUnique: async () => ({ onboardingDismissedAt: dismissedAt }),
      update: async ({ data }) => ({ onboardingDismissedAt: data.onboardingDismissedAt })
    },
    membership: {
      findMany: async () => organizations.map((organization) => ({ organization }))
    }
  };
}

describe('onboarding state', () => {
  it('returns all steps incomplete for a new user', async () => {
    const service = createOnboardingService({ db: createDb() });
    const state = await service.getState('user-1');

    assert.equal(state.visible, true);
    assert.equal(state.completed, false);
    assert.deepEqual(state.steps.map((step) => step.completed), [false, false, false]);
  });

  it('reflects organization and project completion for a partially onboarded user', async () => {
    const service = createOnboardingService({
      db: createDb({
        organizations: [{
          _count: { projects: 1, memberships: 1 }
        }]
      })
    });
    const state = await service.getState('user-1');

    assert.deepEqual(state.steps.map((step) => step.completed), [true, true, false]);
    assert.equal(state.visible, true);
  });

  it('hides the checklist when all server-backed steps are complete', async () => {
    const service = createOnboardingService({
      db: createDb({
        organizations: [{
          _count: { projects: 1, memberships: 2 }
        }]
      })
    });
    const state = await service.getState('user-1');

    assert.equal(state.completed, true);
    assert.equal(state.visible, false);
  });

  it('persists dismiss and resume through the user record', async () => {
    let dismissedAt = null;
    const db = createDb();
    db.user.update = async ({ data }) => {
      dismissedAt = data.onboardingDismissedAt;
      return { onboardingDismissedAt: dismissedAt };
    };
    const service = createOnboardingService({
      db,
      now: () => new Date('2026-12-10T00:00:00.000Z')
    });

    assert.deepEqual(await service.setDismissed('user-1', true), { dismissed: true });
    assert.deepEqual(await service.setDismissed('user-1', false), { dismissed: false });
    assert.equal(dismissedAt, null);
  });
});
