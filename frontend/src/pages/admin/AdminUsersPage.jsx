import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, History, Eye } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { formatDate, extractErrorMessage } from '../../constants/options';

export default function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [historyModal, setHistoryModal] = useState({
    open: false,
    user: null,
    complaints: [],
    loading: false,
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getUsers({
        page,
        limit: 12,
        search: search.trim() || undefined,
      });
      setUsers(data.users || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load residents.'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 250);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  async function openHistory(user) {
    setHistoryModal({ open: true, user, complaints: [], loading: true });
    try {
      const data = await adminService.getUserComplaints(user._id);
      setHistoryModal({
        open: true,
        user: data.user,
        complaints: data.complaints || [],
        loading: false,
      });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load complaint history.'));
      setHistoryModal((p) => ({ ...p, open: false, loading: false }));
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Resident',
      render: (row) => (
        <div>
          <span className="table-title">{row.name}</span>
          <span className="table-sub">{row.email}</span>
        </div>
      ),
    },
    {
      key: 'unit',
      label: 'Room / Unit',
      render: (row) => row.unit || <span className="table-sub">—</span>,
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (row) => row.phone || <span className="table-sub">—</span>,
    },
    {
      key: 'stats',
      label: 'Complaints',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="category-chip">{row.complaintStats?.total || 0} total</span>
          <span className="badge badge-pending">{row.complaintStats?.pending || 0} pending</span>
          <span className="badge badge-resolved">{row.complaintStats?.resolved || 0} resolved</span>
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Registered',
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: 'actions',
      label: 'History',
      render: (row) => (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openHistory(row)}>
          <History size={14} /> View History
        </button>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Residents Management"
      subtitle="View registered residents and inspect their complaint history"
    >
      <div className="card">
        <div className="card-body" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search residents by name, email, or room..."
          />
        </div>

        {loading ? (
          <LoadingState variant="table" />
        ) : error ? (
          <div className="card-body">
            <ErrorState message={error} onRetry={loadUsers} />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={users}
              emptyComponent={
                <EmptyState
                  icon={Users}
                  title="No residents found"
                  description="Registered residents will appear here."
                />
              }
            />
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal
        isOpen={historyModal.open}
        onClose={() => setHistoryModal({ open: false, user: null, complaints: [], loading: false })}
        title={
          historyModal.user
            ? `Complaint History — ${historyModal.user.name}`
            : 'Complaint History'
        }
        wide
      >
        {historyModal.loading ? (
          <LoadingState variant="table" />
        ) : historyModal.complaints.length === 0 ? (
          <EmptyState
            title="No complaints yet"
            description="This resident has not submitted any maintenance requests."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {historyModal.complaints.map((c) => (
              <div
                key={c._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '12px 14px',
                  border: '1px solid var(--border-color)',
                  borderRadius: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                    <span className="ticket-id">{c.ticketId}</span>
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <strong style={{ display: 'block', fontSize: 14 }}>{c.title}</strong>
                  <span className="table-sub">
                    {c.category} · {c.location} · {formatDate(c.createdAt)}
                  </span>
                </div>
                <Link
                  to={`/complaints/${c._id}`}
                  className="btn btn-secondary btn-sm"
                  onClick={() => setHistoryModal((p) => ({ ...p, open: false }))}
                >
                  <Eye size={14} /> Open
                </Link>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
