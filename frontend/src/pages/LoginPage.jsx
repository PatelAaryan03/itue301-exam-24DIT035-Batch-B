import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) {
    const home = role === 'agent' ? '/agent' : role === 'admin' ? '/admin' : '/book';
    return <Navigate to={home} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const signedInCustomer = await login(form);
      const home = signedInCustomer.role === 'agent'
        ? '/agent'
        : signedInCustomer.role === 'admin'
          ? '/admin'
          : '/book';
      navigate(home, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-layout">
      <section className="login-intro">
        <span className="eyebrow hero-eyebrow"><span className="live-dot" /> THE NEXT MOVE IN DELIVERY</span>
        <h1>Move the world.<br /><span>We’ll move the rest.</span></h1>
        <p>Shipping that feels effortless. Every parcel, every milestone, all in one beautifully simple place.</p>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-grid" />
          <div className="globe-orbit orbit-outer" />
          <div className="globe-orbit orbit-inner" />
          <div className="globe-core"><span>SP</span></div>
          <svg className="route-line" viewBox="0 0 520 250" fill="none">
            <path d="M37 183C123 53 198 61 258 135S382 211 483 53" />
            <circle cx="37" cy="183" r="5" />
            <circle cx="483" cy="53" r="5" />
          </svg>
          <div className="floating-coordinate coordinate-left">
            <span className="coordinate-icon">↗</span>
            <span><strong>AMD</strong><small>Origin hub</small></span>
          </div>
          <div className="floating-coordinate coordinate-right">
            <span className="coordinate-icon coordinate-icon-lime">⌖</span>
            <span><strong>On its way</strong><small>Live parcel network</small></span>
          </div>
          <div className="network-caption"><span /> NETWORK STATUS <strong>ALL SYSTEMS GO</strong></div>
        </div>
        <div className="intro-footer"><span>01 — Book in seconds</span><span>02 — Follow every move</span></div>
      </section>
      <section className="login-card" id="login">
        <div className="login-card-top">
          <span className="card-icon" aria-hidden="true">✳</span>
          <span className="secure-label"><span /> SECURE PORTAL</span>
        </div>
        <span className="eyebrow">YOUR SPACE, READY</span>
        <h2>Welcome back<span className="brand-period">.</span></h2>
        <p className="muted">Sign in to pick up right where you left off.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            placeholder="you@example.com"
          />
          <div className="password-label"><label htmlFor="password">Password</label><span>Protected with encryption</span></div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            minLength="8"
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          {error && <p className="message message-error" role="alert">{error}</p>}
          <button className="button button-primary button-wide" disabled={loading}>
            {loading ? 'Connecting…' : 'Enter your workspace'} <span aria-hidden="true">↗</span>
          </button>
        </form>
        <div className="login-divider"><span>PRIVATE BY DESIGN</span></div>
        <p className="form-note">New to SwiftParcel? Your administrator can set up your secure access.</p>
        <div className="login-card-footer"><span>© 2050 SWIFTPARCEL</span><span>BUILT FOR WHAT’S NEXT</span></div>
      </section>
    </main>
  );
}
