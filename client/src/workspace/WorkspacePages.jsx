import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  acceptInvitation,
  createInvitation,
  createOrganization,
  createProject,
  getOrganizations
} from '../api/client.js';

function WorkspaceLayout({ title, children }) {
  return (
    <main className="shell">
      <nav className="nav" aria-label="Main navigation">
        <Link className="brand" to="/">◈ DevFlow</Link>
        <Link className="nav-note" to="/onboarding">Getting started</Link>
      </nav>
      <section className="form-page" aria-labelledby="workspace-title">
        <p className="eyebrow">WORKSPACE SETUP</p>
        <h1 id="workspace-title">{title}</h1>
        {children}
      </section>
    </main>
  );
}

export function OrganizationPage() {
  const [organizations, setOrganizations] = useState([]);
  const [name, setName] = useState('');
  const [inviteUrl, setInviteUrl] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function loadOrganizations() {
    setLoading(true);
    try {
      setOrganizations(await getOrganizations());
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrganizations();
  }, []);

  async function submit(event, action) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      if (action === 'create') {
        await createOrganization(name);
        setName('');
        setNotice('Organization created.');
      } else {
        let token = inviteUrl.trim();
        try {
          token = new URL(token).searchParams.get('token') || token;
        } catch {
          // A pasted token can be accepted without a full invitation URL.
        }
        await acceptInvitation(token);
        setInviteUrl('');
        setNotice('You joined the organization.');
      }
      await loadOrganizations();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <WorkspaceLayout title="Create or join an organization">
      <p className="form-intro">Organizations keep your team's projects and members together.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-notice" role="status">{notice}</p>}
      <form className="product-form" onSubmit={(event) => submit(event, 'create')}>
        <h2>Create a new organization</h2>
        <label>Organization name<input required maxLength="100" value={name} onChange={(event) => setName(event.target.value)} /></label>
        <button className="primary button" disabled={submitting}>Create organization</button>
      </form>
      <form className="product-form secondary-form" onSubmit={(event) => submit(event, 'join')}>
        <h2>Join an organization</h2>
        <p>Open the invitation link you received, or paste it here to join the workspace.</p>
        <label>Invitation link or token<input required value={inviteUrl} onChange={(event) => setInviteUrl(event.target.value)} /></label>
        <button className="secondary button" disabled={submitting}>Accept invitation</button>
      </form>
      <section className="organization-list" aria-labelledby="organizations-heading">
        <h2 id="organizations-heading">Your organizations</h2>
        {loading ? <p role="status">Loading organizations…</p> : organizations.length
          ? <ul>{organizations.map((organization) => <li key={organization.id}>{organization.name} <span>{organization.role}</span></li>)}</ul>
          : <p>You have not joined any organizations yet.</p>}
      </section>
      <Link className="step-link" to="/onboarding">Back to checklist</Link>
    </WorkspaceLayout>
  );
}

export function ProjectPage() {
  const [organizations, setOrganizations] = useState([]);
  const [organizationId, setOrganizationId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getOrganizations()
      .then((items) => {
        setOrganizations(items);
        setOrganizationId(items[0]?.id || '');
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await createProject({ organizationId, name, description });
      setName('');
      setDescription('');
      setNotice('Project created.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <WorkspaceLayout title="Create your first project">
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-notice" role="status">{notice}</p>}
      {loading ? <p role="status">Loading organizations…</p> : organizations.length === 0 ? (
        <div className="onboarding-message">
          <p>Create or join an organization before creating a project.</p>
          <Link className="primary button" to="/organizations/new">Set up an organization</Link>
        </div>
      ) : (
        <form className="product-form" onSubmit={submit}>
          <label>Organization
            <select required value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}>
              {organizations.map((organization) => <option value={organization.id} key={organization.id}>{organization.name}</option>)}
            </select>
          </label>
          <label>Project name<input required maxLength="120" value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>Description<textarea maxLength="500" rows="4" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
          <button className="primary button" disabled={submitting}>{submitting ? 'Creating…' : 'Create project'}</button>
        </form>
      )}
      <Link className="step-link" to="/onboarding">Back to checklist</Link>
    </WorkspaceLayout>
  );
}

export function InvitePage() {
  const [organizations, setOrganizations] = useState([]);
  const [organizationId, setOrganizationId] = useState('');
  const [email, setEmail] = useState('');
  const [inviteUrl, setInviteUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getOrganizations()
      .then((items) => {
        setOrganizations(items);
        setOrganizationId(items[0]?.id || '');
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setInviteUrl('');
    try {
      const result = await createInvitation(organizationId, email);
      setInviteUrl(result.inviteUrl);
      setEmail('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      setError('Copy was unavailable. Select and copy the invitation link instead.');
    }
  }

  return (
    <WorkspaceLayout title="Invite teammates">
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p role="status">Loading organizations…</p> : organizations.length === 0 ? (
        <div className="onboarding-message">
          <p>Create or join an organization before inviting teammates.</p>
          <Link className="primary button" to="/organizations/new">Set up an organization</Link>
        </div>
      ) : (
        <form className="product-form" onSubmit={submit}>
          <label>Organization
            <select required value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}>
              {organizations.map((organization) => <option value={organization.id} key={organization.id}>{organization.name}</option>)}
            </select>
          </label>
          <label>Teammate email<input type="email" autoComplete="email" maxLength="254" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <button className="primary button" disabled={submitting}>{submitting ? 'Creating invite…' : 'Create invite link'}</button>
        </form>
      )}
      {inviteUrl && <div className="invite-result" role="status">
        <p>Share this link with your teammate. It expires in seven days.</p>
        <label>Invitation link<input readOnly value={inviteUrl} onFocus={(event) => event.target.select()} /></label>
        <button className="secondary button" type="button" onClick={copyInvite}>Copy link</button>
      </div>}
      <Link className="step-link" to="/onboarding">Back to checklist</Link>
    </WorkspaceLayout>
  );
}

export function InvitationAcceptPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState({ loading: true, error: '', organization: null });

  useEffect(() => {
    if (!token) {
      setState({ loading: false, error: 'This invitation link is missing its token.', organization: null });
      return;
    }
    acceptInvitation(token)
      .then((organization) => setState({ loading: false, error: '', organization }))
      .catch((requestError) => setState({ loading: false, error: requestError.message, organization: null }));
  }, [token]);

  if (!token) {
    return <WorkspaceLayout title="Accept invitation"><p className="form-error" role="alert">{state.error}</p></WorkspaceLayout>;
  }

  return (
    <WorkspaceLayout title="Join your team">
      {state.loading && <p role="status">Checking your invitation…</p>}
      {state.error && <div className="onboarding-message error-message" role="alert">
        <p>{state.error}</p>
        <p>Sign in or create an account using the email address that received this invitation.</p>
        <div className="actions">
          <Link className="primary button" to={`/login?next=${encodeURIComponent(`/invitations/accept?token=${token}`)}`}>Sign in</Link>
          <Link className="secondary button" to={`/register?next=${encodeURIComponent(`/invitations/accept?token=${token}`)}`}>Create account</Link>
        </div>
      </div>}
      {state.organization && <div className="onboarding-message" role="status">
        <h2>You joined {state.organization.name}</h2>
        <Link className="primary button" to="/onboarding">Continue to your checklist</Link>
      </div>}
    </WorkspaceLayout>
  );
}
