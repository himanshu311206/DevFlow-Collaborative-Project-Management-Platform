import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import OnboardingPage from './OnboardingPage.jsx';
import { getOnboarding, updateOnboardingDismissal } from '../api/client.js';

vi.mock('../api/client.js', () => ({
  getOnboarding: vi.fn(),
  updateOnboardingDismissal: vi.fn()
}));

const steps = [
  { id: 'organization', title: 'Create or join an organization', description: 'Set up a team.', href: '/organizations/new', completed: false },
  { id: 'project', title: 'Create your first project', description: 'Plan work.', href: '/projects/new', completed: false },
  { id: 'teammates', title: 'Invite teammates', description: 'Bring your team.', href: '/team/invite', completed: false }
];

function renderPage() {
  return render(<MemoryRouter><OnboardingPage /></MemoryRouter>);
}

describe('OnboardingPage', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows all actionable steps for a new user', async () => {
    getOnboarding.mockResolvedValue({ dismissed: false, completed: false, steps });
    renderPage();

    expect(await screen.findAllByRole('link', { name: /get started/i })).toHaveLength(3);
    expect(screen.getByText('Create or join an organization')).toBeTruthy();
    expect(screen.getByText('Invite teammates')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /get started/i })[0].getAttribute('href')).toBe('/organizations/new');
  });

  it('shows server-backed progress for a partially complete user', async () => {
    getOnboarding.mockResolvedValue({
      dismissed: false,
      completed: false,
      steps: steps.map((step, index) => ({ ...step, completed: index < 2 }))
    });
    renderPage();

    expect(await screen.findAllByText('Complete')).toHaveLength(2);
    expect(screen.getAllByText('Next step')).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: /get started/i })).toHaveLength(1);
  });

  it('does not show the checklist to a completed user', async () => {
    getOnboarding.mockResolvedValue({
      dismissed: false,
      completed: true,
      steps: steps.map((step) => ({ ...step, completed: true }))
    });
    renderPage();

    expect(await screen.findByText('You’re all set')).toBeTruthy();
    expect(screen.queryByRole('list', { name: /workspace setup checklist/i })).toBeNull();
  });

  it('shows a retryable failure state when the API is unavailable', async () => {
    getOnboarding
      .mockRejectedValueOnce(new Error('Could not load progress.'))
      .mockResolvedValueOnce({ dismissed: false, completed: false, steps });
    renderPage();

    expect((await screen.findByRole('alert')).textContent).toContain('Could not load progress.');
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('list', { name: /workspace setup checklist/i })).toBeTruthy();
  });

  it('persists dismissal and allows the user to resume', async () => {
    getOnboarding
      .mockResolvedValueOnce({ dismissed: false, completed: false, steps })
      .mockResolvedValueOnce({ dismissed: true, completed: false, steps })
      .mockResolvedValueOnce({ dismissed: false, completed: false, steps });
    updateOnboardingDismissal.mockResolvedValue({ dismissed: true });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: /dismiss for now/i }));
    await waitFor(() => expect(updateOnboardingDismissal).toHaveBeenCalledWith(true));
    fireEvent.click(await screen.findByRole('button', { name: /resume checklist/i }));
    await waitFor(() => expect(updateOnboardingDismissal).toHaveBeenCalledWith(false));
    expect(await screen.findByRole('button', { name: /dismiss for now/i })).toBeTruthy();
  });
});
