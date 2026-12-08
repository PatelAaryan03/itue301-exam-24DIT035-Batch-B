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
        <span className="eyebrow">Courier booking, made simple</span>
        <h1>Every delivery, on its way.</h1>
        <p>Book a parcel in a few steps and keep its progress close at hand.</p>
        <div className="intro-stat"><strong>01</strong><span>Book with confidence</span></div>
        <div className="intro-stat"><strong>02</strong><span>Track every milestone</span></div>
      </section>
      <section className="login-card" id="login">
        <div className="card-icon">↗</div>
        <span className="eyebrow">Welcome back</span>
        <h2>Sign in to SwiftParcel</h2>
        <p className="muted">Use your customer or agent account to continue.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
          <label htmlFor="password">Password</label>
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
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="form-note">New customer? Ask your SwiftParcel administrator to create your account.</p>
      </section>
    </main>
  );
}
