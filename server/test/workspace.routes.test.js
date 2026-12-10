import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('registration rejects weak passwords before accessing the database', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Ada', email: 'ada@example.test', password: 'short' })
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
  assert.match(body.message, /Validation failed/);
});

test('organization and project endpoints require authentication', async () => {
  for (const [path, method] of [
    ['/api/v1/organizations', 'GET'],
    ['/api/v1/projects', 'POST'],
    ['/api/v1/organizations/00000000-0000-4000-8000-000000000000/invitations', 'POST'],
    ['/api/v1/invitations/accept', 'POST']
  ]) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      ...(method === 'POST' ? { body: '{}' } : {})
    });
    const body = await response.json();

    assert.equal(response.status, 401, `${method} ${path} must require authentication`);
    assert.equal(body.code, 'UNAUTHENTICATED');
  }
});
