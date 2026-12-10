import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, getOnboarding, registerAccount, setAccessToken } from './client.js';

describe('shared API client', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends registration without requiring an existing access token', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { accessToken: 'issued-token' } })
    });

    await registerAccount({ email: 'ada@example.test', password: 'a-strong-password' });

    expect(fetch).toHaveBeenCalledWith('/api/v1/auth/register', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }));
  });

  it('attaches the session bearer token to protected API requests', async () => {
    setAccessToken('session-token');
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { visible: true } })
    });

    await getOnboarding();

    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer session-token');
  });

  it('does not send server stack details to the client', async () => {
    setAccessToken('session-token');
    fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ success: false, message: 'database password exposed', stack: 'private stack' })
    });

    await expect(apiRequest('/onboarding')).rejects.toThrow('The server could not complete this request.');
  });
});
