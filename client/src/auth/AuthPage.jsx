import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { loginAccount, registerAccount, setAccessToken } from '../api/client.js';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const nextPath = searchParams.get('next');
  const redirectPath = nextPath?.startsWith('/') && !nextPath.startsWith('//') && !nextPath.includes('\\')
    ? nextPath
    : '/onboarding';

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const session = isRegister
        ? await registerAccount({ name, email, password })
        : await loginAccount({ email, password });
      setAccessToken(session.accessToken);
      navigate(redirectPath, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="shell">
      <nav className="nav" aria-label="Main navigation">
        <Link className="brand" to="/">◈ DevFlow</Link>
        <Link className="nav-note" to="/">Back to home</Link>
      </nav>
      <section className="form-page" aria-labelledby="auth-title">
        <p className="eyebrow">YOUR WORKSPACE STARTS HERE</p>
        <h1 id="auth-title">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <form className="product-form" onSubmit={submit}>
          {isRegister && (
            <label>
              Name
              <input autoComplete="name" maxLength="80" required value={name} onChange={(event) => setName(event.target.value)} />
            </label>
          )}
          <label>
            Email
            <input autoComplete="email" type="email" maxLength="254" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Password
            <input autoComplete={isRegister ? 'new-password' : 'current-password'} type="password" minLength="8" maxLength="72" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary button" type="submit" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="form-switch">
          {isRegister ? 'Already have an account?' : 'New to DevFlow?'}{' '}
          <Link to={`${isRegister ? '/login' : '/register'}${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ''}`}>
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </section>
    </main>
  );
}
