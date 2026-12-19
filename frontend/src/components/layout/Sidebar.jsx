import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Users,
  Wrench,
  BarChart3,
  UserCircle,
  LogOut,
  CheckSquare,
  History,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getInitials } from '../../constants/options';

const NAV_CONFIG = {
  user: [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, end: true },
    { label: 'Create Complaint', to: '/complaints/new', icon: PlusCircle },
    { label: 'My Complaints', to: '/complaints', icon: ClipboardList, end: true },
    { label: 'Profile', to: '/profile', icon: UserCircle },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'All Complaints', to: '/admin/complaints', icon: ClipboardList },
    { label: 'Technicians', to: '/admin/technicians', icon: Wrench },
    { label: 'Residents', to: '/admin/users', icon: Users },
    { label: 'Reports & Export', to: '/admin/reports', icon: BarChart3 },
    { label: 'Profile', to: '/profile', icon: UserCircle },
  ],
  technician: [
    { label: 'Dashboard', to: '/technician', icon: LayoutDashboard, end: true },
    { label: 'Assigned Jobs', to: '/technician/complaints', icon: CheckSquare },
    { label: 'Work History', to: '/technician/history', icon: History },
    { label: 'Profile', to: '/profile', icon: UserCircle },
  ],
};

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const items = NAV_CONFIG[user?.role] || [];

  async function handleLogout() {
    try {
      await logout();
      toast.info('You have been logged out.');
      navigate('/login');
    } catch {
      toast.error('Logout failed. Please try again.');
    }
  }

  return (
    <>
      <div
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Wrench size={20} />
          </div>
          <div className="brand-text" style={{ flex: 1 }}>
            <h2>FixMate</h2>
            <span>Maintenance Hub</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost menu-toggle"
            style={{ color: '#cbd5e1', borderColor: 'rgba(255,255,255,0.15)' }}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="sidebar-section-label">
            {user?.role === 'admin'
              ? 'Administration'
              : user?.role === 'technician'
                ? 'Technician Portal'
                : 'Resident Portal'}
          </span>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar">{getInitials(user?.name)}</div>
            <div className="sidebar-user-meta">
              <strong>{user?.name || 'User'}</strong>
              <span>{user?.role === 'user' ? 'Resident' : user?.role}</span>
            </div>
          </div>
          <button type="button" className="logout-btn" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
