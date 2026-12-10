import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOnboarding, updateOnboardingDismissal } from '../api/client.js';

export default function OnboardingPage() {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setState(await getOnboarding());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  async function setDismissed(dismissed) {
    setSaving(true);
    setError('');
    try {
      await updateOnboardingDismissal(dismissed);
      await loadState();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="shell">
      <nav className="nav" aria-label="Main navigation">
        <Link className="brand" to="/">◈ DevFlow</Link>
        <Link className="nav-note" to="/">Back to home</Link>
      </nav>

      <section className="onboarding" aria-labelledby="onboarding-title">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1 id="onboarding-title">Getting started</h1>
        <p className="intro">A few steps help your team get the most out of DevFlow. You can leave this page whenever you like.</p>

        {loading && <p className="onboarding-status" role="status">Loading your workspace progress…</p>}

        {!loading && error && (
          <div className="onboarding-message error-message" role="alert">
            <p>{error}</p>
            <button className="secondary button" type="button" onClick={loadState}>Try again</button>
          </div>
        )}

        {!loading && !error && state?.completed && (
          <div className="onboarding-message" role="status">
            <h2>You’re all set</h2>
            <p>Your workspace already has an organization, a project, and teammates.</p>
          </div>
        )}

        {!loading && !error && state?.dismissed && !state.completed && (
          <div className="onboarding-message">
            <h2>Checklist paused</h2>
            <p>Your progress is saved. Resume whenever you’re ready.</p>
            <button className="primary button" type="button" disabled={saving} onClick={() => setDismissed(false)}>
              {saving ? 'Resuming…' : 'Resume checklist'}
            </button>
          </div>
        )}

        {!loading && !error && !state?.dismissed && !state?.completed && (
          <>
            <ol className="checklist" aria-label="Workspace setup checklist">
              {state.steps.map((step) => (
                <li className={`checklist-step${step.completed ? ' is-complete' : ''}`} key={step.id}>
                  <span className="step-indicator" aria-hidden="true">{step.completed ? '✓' : ''}</span>
                  <div className="step-copy">
                    <h2>{step.title}</h2>
                    <p>{step.description}</p>
                    {!step.completed && <Link className="step-link" to={step.href}>Get started <span aria-hidden="true">→</span></Link>}
                  </div>
                  <span className="step-status">{step.completed ? 'Complete' : 'Next step'}</span>
                </li>
              ))}
            </ol>
            <button className="secondary button dismiss-button" type="button" disabled={saving} onClick={() => setDismissed(true)}>
              {saving ? 'Saving…' : 'Dismiss for now'}
            </button>
          </>
        )}

        {!loading && !error && state?.dismissed && state.completed && (
          <div className="onboarding-message" role="status">
            <h2>You’re all set</h2>
            <p>Your workspace already has an organization, a project, and teammates.</p>
          </div>
        )}
      </section>
    </main>
  );
}
