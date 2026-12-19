import { Menu, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar({ title, subtitle, onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="menu-toggle"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="navbar-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <div className="navbar-right">
        {user?.role === 'user' && (
          <Link to="/complaints/new" className="btn btn-primary btn-sm">
            <PlusCircle size={15} />
            <span>New Complaint</span>
          </Link>
        )}
        <span className="role-pill">
          {user?.role === 'user' ? 'Resident' : user?.role}
        </span>
      </div>
    </header>
  );
}
