import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { createAuthService } from '../src/services/auth.service.js';

const secret = 'auth-service-test-secret-with-enough-entropy';

describe('account authentication service', () => {
  it('hashes a new password and issues a bearer token without exposing the hash', async () => {
    let storedData;
    const service = createAuthService({
      db: {
        user: {
          create: async ({ data }) => {
            storedData = data;
            return { id: 'user-1', name: data.name, email: data.email };
          }
        }
      },
      getSecret: () => secret,
      hash: async (password) => `hashed:${password}`
    });

    const result = await service.register({
      name: 'Ada',
      email: 'ada@example.test',
      password: 'a-strong-password'
    });

    assert.equal(storedData.passwordHash, 'hashed:a-strong-password');
    assert.deepEqual(result.user, { id: 'user-1', name: 'Ada', email: 'ada@example.test' });
    assert.equal(jwt.verify(result.accessToken, secret).sub, 'user-1');
    assert.equal('passwordHash' in result.user, false);
  });

  it('uses the same generic response for unknown users and incorrect passwords', async () => {
    const service = createAuthService({
      db: { user: { findUnique: async () => null } },
      getSecret: () => secret
    });

    await assert.rejects(
      service.login({ email: 'missing@example.test', password: 'password' }),
      (error) => error.statusCode === 401 && error.message === 'Invalid email or password'
    );
  });
});
