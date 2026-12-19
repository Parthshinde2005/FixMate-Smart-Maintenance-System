import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME_PATHS } from '../../constants/options';

export default function NotFoundPage() {
  const { user, isAuthenticated } = useAuth();
  const homePath = isAuthenticated ? ROLE_HOME_PATHS[user?.role] || '/dashboard' : '/';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--bg-app)',
      }}
    >
      <div className="card" style={{ maxWidth: 460, width: '100%', textAlign: 'center', padding: 40 }}>
        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: '50%',
            background: 'var(--color-primary-soft)',
            color: 'var(--color-primary)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 18px',
          }}
        >
          <Compass size={32} />
        </div>
        <h1 style={{ fontSize: 52, fontWeight: 800, color: 'var(--color-primary)', lineHeight: 1 }}>
          404
        </h1>
        <h2 style={{ fontSize: 20, marginTop: 8, marginBottom: 10 }}>Page not found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link to={homePath} className="btn btn-primary">
          <ArrowLeft size={16} />
          <span>{isAuthenticated ? 'Return to Dashboard' : 'Back to Home'}</span>
        </Link>
      </div>
    </div>
  );
}
