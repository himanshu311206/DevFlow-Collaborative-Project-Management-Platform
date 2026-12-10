import { useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AuthPage from './auth/AuthPage.jsx';
import { clearAccessToken, hasAccessToken } from './api/client.js';
import OnboardingPage from './onboarding/OnboardingPage.jsx';
import {
  InvitationAcceptPage,
  InvitePage,
  OrganizationPage,
  ProjectPage
} from './workspace/WorkspacePages.jsx';

function Home() {
  const [authenticated, setAuthenticated] = useState(hasAccessToken());

  return <main className="shell">
    <nav className="nav">
      <Link className="brand" to="/">◈ DevFlow</Link>
      {authenticated ? <div className="nav-actions">
        <Link className="nav-note" to="/onboarding">Getting started</Link>
        <button className="nav-note nav-button" type="button" onClick={() => { clearAccessToken(); setAuthenticated(false); }}>Sign out</button>
      </div> : <div className="nav-actions">
        <Link className="nav-note" to="/login">Sign in</Link>
        <Link className="nav-note" to="/register">Create account</Link>
      </div>}
    </nav>
    <section className="hero">
      <p className="eyebrow">COLLABORATE · PLAN · DELIVER</p>
      <h1>Make teamwork<br /><span>flow naturally.</span></h1>
      <p className="intro">A shared workspace for projects, tasks and teams. Built collaboratively by our student engineering team.</p>
      <div className="actions"><a className="primary" href="https://github.com/rajan9test/DevFlow-Collaborative-Project-Management-Platform/issues">Explore student issues</a><a className="secondary" href="/api-docs">API documentation</a></div>
    </section>
    <section className="cards"><article><b>01 / PLAN</b><h2>Organize projects</h2><p>Bring work, people and priorities into one place.</p></article><article><b>02 / TRACK</b><h2>Move work forward</h2><p>Break projects into actionable tasks and milestones.</p></article><article><b>03 / LEARN</b><h2>Build together</h2><p>Practice real GitHub collaboration through student-owned issues.</p></article></section>
    <footer>DevFlow · Collaborative Project Management Platform</footer>
  </main>;
}

function ProtectedRoute({ children }) {
  const location = useLocation();
  if (!hasAccessToken()) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return children;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
    <Route path="/organizations/new" element={<ProtectedRoute><OrganizationPage /></ProtectedRoute>} />
    <Route path="/projects/new" element={<ProtectedRoute><ProjectPage /></ProtectedRoute>} />
    <Route path="/team/invite" element={<ProtectedRoute><InvitePage /></ProtectedRoute>} />
    <Route path="/invitations/accept" element={<ProtectedRoute><InvitationAcceptPage /></ProtectedRoute>} />
    <Route path="*" element={<Home />} />
  </Routes>;
}