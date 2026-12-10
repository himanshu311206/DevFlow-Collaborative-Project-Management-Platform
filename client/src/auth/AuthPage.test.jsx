import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AuthPage from './AuthPage.jsx';
import { registerAccount, setAccessToken } from '../api/client.js';

vi.mock('../api/client.js', () => ({
  loginAccount: vi.fn(),
  registerAccount: vi.fn(),
  setAccessToken: vi.fn()
}));

describe('account registration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates an account, stores the returned token, and continues to onboarding', async () => {
    registerAccount.mockResolvedValue({
      accessToken: 'issued-session-token',
      user: { id: 'user-1', name: 'Ada', email: 'ada@example.test' }
    });
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/onboarding" element={<h1>Onboarding checklist</h1>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'a-strong-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Onboarding checklist' })).toBeTruthy();
    expect(registerAccount).toHaveBeenCalledWith({
      name: 'Ada',
      email: 'ada@example.test',
      password: 'a-strong-password'
    });
    await waitFor(() => expect(setAccessToken).toHaveBeenCalledWith('issued-session-token'));
  });
});
