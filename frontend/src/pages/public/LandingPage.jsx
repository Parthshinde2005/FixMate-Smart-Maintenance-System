import { Link } from 'react-router-dom';
import {
  Wrench,
  ShieldCheck,
  Clock,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Users,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME_PATHS } from '../../constants/options';

const FEATURES = [
  {
    icon: ClipboardList,
    title: 'Instant Ticket Tracking',
    desc: 'Every maintenance request receives a unique atomic ticket ID like FM-2026-0001 with full activity logs.',
  },
  {
    icon: Users,
    title: 'Role-Based Workspaces',
    desc: 'Dedicated dashboards for Residents, Administrators, and Technicians with strict backend authorization.',
  },
  {
    icon: Wrench,
    title: 'Smart Technician Dispatch',
    desc: 'Assign or reassign technicians based on live workload, specialization, and account availability.',
  },
  {
    icon: Clock,
    title: 'Validated Status Workflow',
    desc: 'Enforced progression from Pending → Assigned → In Progress → Resolved prevents invalid jumps.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics & CSV',
    desc: 'Monitor complaint volume by status, category, and monthly trends with one-click CSV report exports.',
  },
  {
    icon: ShieldCheck,
    title: 'Security First',
    desc: 'HttpOnly JWT sessions, bcrypt hashing, input validation, rate limiting, and Helmet protection built in.',
  },
];

const WORKFLOW = [
  { step: '1', title: 'Resident Reports', desc: 'Raise a ticket with category, priority, location, and optional photo.' },
  { step: '2', title: 'Admin Assigns', desc: 'Review urgency, adjust priority if needed, and assign a technician.' },
  { step: '3', title: 'Technician Resolves', desc: 'Log work notes, start repair, and resolve with detailed notes.' },
  { step: '4', title: 'Feedback & Insights', desc: 'Residents rate completed work while admins track resolution metrics.' },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = user ? ROLE_HOME_PATHS[user.role] || '/dashboard' : '/dashboard';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="public-header">
        <div className="public-container public-nav">
          <Link to="/" className="public-brand">
            <div className="brand-mark" style={{ width: 36, height: 36 }}>
              <Wrench size={18} />
            </div>
            <span>FixMate</span>
          </Link>

          <nav className="public-nav-actions">
            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn btn-primary">
                <span>Open Dashboard</span>
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="public-container hero-grid">
          <div>
            <div className="hero-eyebrow">
              <Zap size={14} />
              <span>Smart Complaint &amp; Maintenance Platform</span>
            </div>
            <h1>Resolve campus, hostel &amp; facility issues faster.</h1>
            <p>
              FixMate centralizes resident maintenance requests, technician dispatching,
              workflow tracking, and analytics inside one clean, secure platform.
            </p>
            <div className="hero-actions">
              <Link to={isAuthenticated ? dashboardPath : '/register'} className="btn btn-lg" style={{ background: '#fff', color: 'var(--color-primary)' }}>
                <span>{isAuthenticated ? 'Go to Dashboard' : 'Report an Issue'}</span>
                <ArrowRight size={17} />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="btn btn-lg"
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    color: '#fff',
                    borderColor: 'rgba(255,255,255,0.28)',
                  }}
                >
                  Sign in to Portal
                </Link>
              )}
            </div>
          </div>

          <div className="hero-preview" aria-hidden="true">
            <div className="preview-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="ticket-id">FM-2026-0042</span>
                <span className="badge badge-in-progress"><span className="badge-dot" />In Progress</span>
              </div>
              <strong style={{ display: 'block', fontSize: 15, marginBottom: 4 }}>
                Ceiling fan regulator sparking in Room 204
              </strong>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Block A · Electrical · Assigned to Vikram Patel
              </span>
            </div>

            <div className="preview-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="ticket-id">FM-2026-0041</span>
                <span className="badge badge-resolved"><span className="badge-dot" />Resolved</span>
              </div>
              <strong style={{ display: 'block', fontSize: 15, marginBottom: 4 }}>
                Common washroom drain cleared on 1st floor
              </strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#166534' }}>
                <CheckCircle2 size={14} />
                <span>Resolved &amp; rated 5/5 by resident</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 12 }}>
              {[
                { label: 'Ticket Status', val: 'Live' },
                { label: 'User Roles', val: '3 Portals' },
                { label: 'Audit Trail', val: '100%' },
              ].map((m) => (
                <div
                  key={m.label}
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{m.val}</div>
                  <div style={{ fontSize: 11, color: '#bfdbfe' }}>{m.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="public-container">
          <div className="section-heading">
            <h2>Everything facilities teams need</h2>
            <p>Built for colleges, hostels, apartments, offices, and residential societies.</p>
          </div>
          <div className="features-grid">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="feature-card">
                  <div className="feature-icon">
                    <Icon size={22} />
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="landing-section alt">
        <div className="public-container">
          <div className="section-heading">
            <h2>Clear, accountable workflow</h2>
            <p>Every transition is validated on the server and recorded in an immutable activity log.</p>
          </div>
          <div className="workflow-strip">
            {WORKFLOW.map((item) => (
              <div key={item.step} className="workflow-step-card">
                <div className="workflow-num">{item.step}</div>
                <h3 style={{ fontSize: 16, marginBottom: 6 }}>{item.title}</h3>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="public-footer" style={{ marginTop: 'auto' }}>
        <div className="public-container footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Wrench size={16} color="#60a5fa" />
            <strong style={{ color: '#fff' }}>FixMate</strong>
            <span>— Smart Complaint &amp; Maintenance Management System</span>
          </div>
          <span>MERN Stack Application · Built for reliable facility operations</span>
        </div>
      </footer>
    </div>
  );
}
