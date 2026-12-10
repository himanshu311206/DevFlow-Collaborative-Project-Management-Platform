const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const ACCESS_TOKEN_KEY = 'devflow.accessToken';

export function setAccessToken(token) {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken() {
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function hasAccessToken() {
  return Boolean(window.sessionStorage.getItem(ACCESS_TOKEN_KEY));
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest(path, { method = 'GET', body, authenticated = true } = {}) {
  const token = window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (authenticated && !token) {
    throw new ApiError('Sign in to continue.', 401);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...(token && authenticated ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  } catch {
    throw new ApiError('Unable to reach DevFlow. Check your connection and try again.');
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new ApiError('DevFlow returned an invalid response.', response.status);
  }

  if (!response.ok || result.success !== true) {
    const message = response.status >= 500
      ? 'The server could not complete this request. Please try again.'
      : result.message || 'The request could not be completed.';
    throw new ApiError(message, response.status);
  }

  return result.data;
}

export function getOnboarding() {
  return apiRequest('/onboarding');
}

export function updateOnboardingDismissal(dismissed) {
  return apiRequest('/onboarding', { method: 'PATCH', body: { dismissed } });
}

export function registerAccount(body) {
  return apiRequest('/auth/register', { method: 'POST', body, authenticated: false });
}

export function loginAccount(body) {
  return apiRequest('/auth/login', { method: 'POST', body, authenticated: false });
}

export function getOrganizations() {
  return apiRequest('/organizations');
}

export function createOrganization(name) {
  return apiRequest('/organizations', { method: 'POST', body: { name } });
}

export function createProject(body) {
  return apiRequest('/projects', { method: 'POST', body });
}

export function createInvitation(organizationId, email) {
  return apiRequest(`/organizations/${organizationId}/invitations`, {
    method: 'POST',
    body: { email }
  });
}

export function acceptInvitation(token) {
  return apiRequest('/invitations/accept', { method: 'POST', body: { token } });
}
