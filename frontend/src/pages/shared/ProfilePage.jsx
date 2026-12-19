import { useState } from 'react';
import { User, Mail, Phone, Home, Shield, Wrench, Save } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import FormInput from '../../components/common/FormInput';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { formatDate, getInitials, extractErrorMessage } from '../../constants/options';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    unit: user?.unit || '',
  });
  const [saving, setSaving] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const updated = await authService.updateMe({
        name: form.name.trim(),
        phone: form.phone.trim(),
        unit: form.unit.trim(),
      });
      updateUserState(updated);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout title="My Profile" subtitle="Manage your personal details and account information">
      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Account Details</h3>
              <p>Keep your contact information current for faster maintenance updates.</p>
            </div>
          </div>
          <div className="card-body">
            <form onSubmit={handleSave}>
              <FormInput
                label="Full Name"
                name="name"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                icon={User}
                required
              />
              <FormInput
                label="Email Address"
                name="email"
                value={user?.email || ''}
                icon={Mail}
                disabled
                hint="Email addresses cannot be changed from this page."
              />
              <div className="form-row">
                <FormInput
                  label="Phone Number"
                  name="phone"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  icon={Phone}
                />
                <FormInput
                  label={user?.role === 'technician' ? 'Assigned Area' : 'Room / Unit / Office'}
                  name="unit"
                  value={form.unit}
                  onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                  placeholder="Block A - Room 204"
                  icon={Home}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? <span className="spinner" /> : <Save size={15} />}
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '28px 24px' }}>
            <div className="avatar avatar-lg" style={{ margin: '0 auto 14px' }}>
              {getInitials(user?.name)}
            </div>
            <h3 style={{ fontSize: 18 }}>{user?.name}</h3>
            <p className="table-sub" style={{ marginTop: 4 }}>{user?.email}</p>
            <div style={{ marginTop: 12 }}>
              <span className="role-pill">
                {user?.role === 'user' ? 'Resident' : user?.role}
              </span>
            </div>

            <div
              style={{
                marginTop: 22,
                paddingTop: 18,
                borderTop: '1px solid var(--border-color)',
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                fontSize: 13.5,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Shield size={14} /> Account Status
                </span>
                <span className={`badge ${user?.isActive ? 'badge-resolved' : 'badge-cancelled'}`}>
                  <span className="badge-dot" />
                  {user?.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              {user?.role === 'technician' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Wrench size={14} /> Specialization
                  </span>
                  <strong>{user?.specialization || 'General Maintenance'}</strong>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Member Since</span>
                <strong>{formatDate(user?.createdAt)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
