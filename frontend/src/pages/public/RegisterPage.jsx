import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wrench,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Home,
  Phone,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import FormInput from '../../components/common/FormInput';
import { extractErrorMessage } from '../../constants/options';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    unit: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  function validate() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      errs.password = 'Password must be at least 8 characters long.';
    } else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      errs.password = 'Password must contain at least one letter and one number.';
    }
    if (form.confirmPassword !== form.password) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setError('');

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        unit: form.unit.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      toast.success('Account created! Welcome to FixMate.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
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
          <h1>Join your facility maintenance portal.</h1>
          <p>
            Create a resident account to report issues, attach photos, track status changes,
            and rate completed repairs.
          </p>
          <div className="auth-bullets">
            <div className="auth-bullet">
              <CheckCircle2 size={17} color="#60a5fa" />
              <span>Public signup creates resident accounts only</span>
            </div>
            <div className="auth-bullet">
              <CheckCircle2 size={17} color="#60a5fa" />
              <span>Technician and admin access is strictly managed by admins</span>
            </div>
            <div className="auth-bullet">
              <CheckCircle2 size={17} color="#60a5fa" />
              <span>Your complaints remain private and visible only to you and staff</span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: 12.5, color: '#93c5fd' }}>
          Secure authentication powered by bcrypt &amp; HttpOnly JWT cookies
        </p>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card" style={{ maxWidth: 490 }}>
          <div style={{ marginBottom: 16 }}>
            <Link to="/" className="table-sub" style={{ color: 'var(--color-primary-light)', fontWeight: 600 }}>
              ← Back to home
            </Link>
          </div>
          <h2>Create Resident Account</h2>
          <p className="auth-card-sub">Fill in your details to get started.</p>

          {error && (
            <div className="auth-error-banner" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <FormInput
              label="Full name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Aarav Verma"
              icon={User}
              required
              error={fieldErrors.name}
            />

            <FormInput
              label="Email address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              icon={Mail}
              required
              error={fieldErrors.email}
            />

            <div className="form-row">
              <FormInput
                label="Phone (optional)"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                icon={Phone}
              />
              <FormInput
                label="Room / Flat (optional)"
                name="unit"
                value={form.unit}
                onChange={handleChange}
                placeholder="Block A - 204"
                icon={Home}
              />
            </div>

            <div className="form-row">
              <FormInput
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                placeholder="Min 8 chars, letters + digits"
                icon={Lock}
                required
                error={fieldErrors.password}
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
              <FormInput
                label="Confirm password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Repeat password"
                icon={Lock}
                required
                error={fieldErrors.confirmPassword}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={submitting}
              style={{ marginTop: 4 }}
            >
              {submitting && <span className="spinner" />}
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 18, color: 'var(--text-secondary)', fontSize: 13.5 }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--color-primary-light)', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
