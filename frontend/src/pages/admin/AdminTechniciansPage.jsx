import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Star, Power, Wrench } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import FormInput from '../../components/common/FormInput';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../constants/options';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  specialization: '',
  phone: '',
};

export default function AdminTechniciansPage() {
  const toast = useToast();
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadTechnicians = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getTechnicians({
        search: search.trim() || undefined,
      });
      setTechnicians(data.technicians || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load technicians.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(loadTechnicians, 250);
    return () => clearTimeout(timer);
  }, [loadTechnicians]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminService.createTechnician({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        specialization: form.specialization.trim(),
        phone: form.phone.trim(),
      });
      toast.success(res.message);
      setShowCreateModal(false);
      setForm(EMPTY_FORM);
      await loadTechnicians();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(tech) {
    setTogglingId(tech._id);
    try {
      const res = await adminService.toggleTechnicianStatus(tech._id, !tech.isActive);
      toast.success(res.message);
      await loadTechnicians();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Technician',
      render: (row) => (
        <div>
          <span className="table-title">{row.name}</span>
          <span className="table-sub">{row.email}</span>
        </div>
      ),
    },
    {
      key: 'specialization',
      label: 'Specialization',
      render: (row) => (
        <span className="category-chip">{row.specialization || 'General Maintenance'}</span>
      ),
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (row) => row.phone || <span className="table-sub">—</span>,
    },
    {
      key: 'workload',
      label: 'Workload',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="badge badge-assigned">{row.workload?.active || 0} active</span>
          <span className="badge badge-resolved">{row.workload?.resolved || 0} resolved</span>
        </div>
      ),
    },
    {
      key: 'rating',
      label: 'Rating',
      render: (row) =>
        row.workload?.avgRating ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
            <Star size={14} fill="#f59e0b" color="#f59e0b" />
            {row.workload.avgRating}
          </span>
        ) : (
          <span className="table-sub">—</span>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span className={`badge ${row.isActive ? 'badge-resolved' : 'badge-cancelled'}`}>
          <span className="badge-dot" />
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: 'actions',
      label: 'Action',
      render: (row) => (
        <button
          type="button"
          className={`btn btn-sm ${row.isActive ? 'btn-danger-outline' : 'btn-success'}`}
          disabled={togglingId === row._id}
          onClick={() => handleToggleStatus(row)}
        >
          <Power size={13} />
          <span>{row.isActive ? 'Deactivate' : 'Activate'}</span>
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Technician Management"
      subtitle="Create technician accounts, track active workload, and manage availability"
    >
      <div className="page-header">
        <div />
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          <UserPlus size={16} /> Add Technician
        </button>
      </div>

      <div className="card">
        <div className="card-body" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search technicians by name, email, or specialization..."
          />
        </div>

        {loading ? (
          <LoadingState variant="table" />
        ) : error ? (
          <div className="card-body">
            <ErrorState message={error} onRetry={loadTechnicians} />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={technicians}
            emptyComponent={
              <EmptyState
                icon={Wrench}
                title="No technicians found"
                description="Add technician accounts so admins can assign complaints to them."
                action={
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowCreateModal(true)}
                  >
                    <UserPlus size={15} /> Add First Technician
                  </button>
                }
              />
            }
          />
        )}
      </div>

      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Technician Account"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowCreateModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="createTechForm"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving && <span className="spinner" />}
              <span>Create Account</span>
            </button>
          </>
        }
      >
        <form id="createTechForm" onSubmit={handleCreate}>
          <FormInput
            label="Full Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Rajesh Nair"
            required
          />
          <FormInput
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="rajesh.tech@fixmate.local"
            required
          />
          <FormInput
            label="Temporary Password"
            name="password"
            type="password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            placeholder="Min 8 chars, letters + numbers"
            hint="Share this securely with the technician after account creation."
            required
          />
          <div className="form-row">
            <FormInput
              label="Specialization"
              name="specialization"
              value={form.specialization}
              onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
              placeholder="Electrical / Plumbing / Wi-Fi"
            />
            <FormInput
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98765 00000"
            />
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
