import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wrench, Mail, Lock, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import FormInput from '../../components/common/FormInput';
import { ROLE_HOME_PATHS, extractErrorMessage } from '../../constants/options';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const user = await login({
        email: form.email.trim(),
        password: form.password,
      });
      toast.success(`Welcome back, ${user.name}!`);
      navigate(ROLE_HOME_PATHS[user.role] || '/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand-panel">
        <Link to="/" className="public-brand" style={{ color: '#fff' }}>
          <div className="brand-mark">
            <Wrench size={20} />
          </div>
          <span>FixMate</span>
        </Link>

        <div>
          <h1>Maintenance workflows, simplified and transparent.</h1>
          <p>
            Sign in to submit complaints, track technician progress in real time, manage
            assignments, and review resolution analytics.
          </p>
          <div className="auth-bullets">
            <div className="auth-bullet">
              <CheckCircle2 size={17} color="#60a5fa" />
              <span>Unique human-readable ticket IDs for every request</span>
            </div>
            <div className="auth-bullet">
              <CheckCircle2 size={17} color="#60a5fa" />
              <span>Role-protected portals for residents, admins &amp; technicians</span>
            </div>
            <div className="auth-bullet">
              <CheckCircle2 size={17} color="#60a5fa" />
              <span>Complete audit trail &amp; resolution feedback ratings</span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: 12.5, color: '#93c5fd' }}>
          FixMate — Smart Complaint &amp; Maintenance Management
        </p>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card">
          <div style={{ marginBottom: 20 }}>
            <Link to="/" className="table-sub" style={{ color: 'var(--color-primary-light)', fontWeight: 600 }}>
              ← Back to home
            </Link>
          </div>
          <h2>Sign in to FixMate</h2>
          <p className="auth-card-sub">Enter your account credentials to continue.</p>

          {error && (
            <div className="auth-error-banner" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormInput
              label="Email address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              icon={Mail}
              required
              autoComplete="email"
            />

            <FormInput
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              icon={Lock}
              required
              autoComplete="current-password"
              rightElement={
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={submitting}
              style={{ marginTop: 6 }}
            >
              {submitting && <span className="spinner" />}
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-secondary)', fontSize: 13.5 }}>
            New resident?{' '}
            <Link to="/register" style={{ color: 'var(--color-primary-light)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>

          <div className="demo-box">
            <strong>Local Demo Accounts (after running seed script)</strong>
            <div className="table-sub" style={{ marginBottom: 8 }}>
              Check <code>README.md</code> for the local-only demo passwords.
            </div>
            <div className="demo-pills">
              {[
                { label: 'Admin', email: 'admin@fixmate.local' },
                { label: 'Technician', email: 'vikram.tech@fixmate.local' },
                { label: 'Resident', email: 'resident@fixmate.local' },
              ].map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setForm((prev) => ({ ...prev, email: acct.email }))}
                >
                  Fill {acct.label} Email
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
