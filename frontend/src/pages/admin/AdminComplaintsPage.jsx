import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Download } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/common/SearchBar';
import FilterPanel from '../../components/common/FilterPanel';
import DataTable from '../../components/common/DataTable';
import Pagination from '../../components/common/Pagination';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  formatDate,
  extractErrorMessage,
} from '../../constants/options';

export default function AdminComplaintsPage() {
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [priority, setPriority] = useState('All');
  const [page, setPage] = useState(1);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getComplaints({
        page,
        limit: 12,
        search: search.trim() || undefined,
        status: status !== 'All' ? status : undefined,
        category: category !== 'All' ? category : undefined,
        priority: priority !== 'All' ? priority : undefined,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load complaints.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category, priority]);

  useEffect(() => {
    const timer = setTimeout(loadComplaints, 250);
    return () => clearTimeout(timer);
  }, [loadComplaints]);

  async function handleExport() {
    setExporting(true);
    try {
      await adminService.exportReportsCsv({
        search: search.trim() || undefined,
        status: status !== 'All' ? status : undefined,
        category: category !== 'All' ? category : undefined,
        priority: priority !== 'All' ? priority : undefined,
      });
      toast.success('CSV export downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Export failed.'));
    } finally {
      setExporting(false);
    }
  }

  function resetFilters() {
    setSearch('');
    setStatus('All');
    setCategory('All');
    setPriority('All');
    setPage(1);
  }

  const columns = [
    {
      key: 'ticketId',
      label: 'Ticket',
      render: (row) => <span className="ticket-id">{row.ticketId}</span>,
    },
    {
      key: 'title',
      label: 'Complaint',
      render: (row) => (
        <div>
          <span className="table-title">{row.title}</span>
          <span className="table-sub">
            {row.createdBy?.name || '—'} · {row.location}
          </span>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => <span className="category-chip">{row.category}</span>,
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'assignedTo',
      label: 'Technician',
      render: (row) =>
        row.assignedTo?.name || (
          <span className="badge badge-pending" style={{ fontSize: 11 }}>
            Unassigned
          </span>
        ),
    },
    {
      key: 'createdAt',
      label: 'Date',
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <Link to={`/complaints/${row._id}`} className="btn btn-secondary btn-sm">
          <Eye size={14} /> Manage
        </Link>
      ),
    },
  ];

  const hasFilters = search || status !== 'All' || category !== 'All' || priority !== 'All';

  return (
    <DashboardLayout
      title="All Complaints"
      subtitle="Review, prioritize, assign technicians, and manage every facility ticket"
    >
      <div className="page-header">
        <div />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? <span className="spinner spinner-dark" /> : <Download size={15} />}
          <span>Export CSV</span>
        </button>
      </div>

      <div className="card">
        <div className="card-body" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
            />
            <FilterPanel
              showReset={Boolean(hasFilters)}
              onReset={resetFilters}
              filters={[
                {
                  key: 'status',
                  label: 'Status',
                  value: status,
                  options: COMPLAINT_STATUSES,
                  onChange: (val) => {
                    setStatus(val);
                    setPage(1);
                  },
                },
                {
                  key: 'category',
                  label: 'Category',
                  value: category,
                  options: COMPLAINT_CATEGORIES,
                  onChange: (val) => {
                    setCategory(val);
                    setPage(1);
                  },
                },
                {
                  key: 'priority',
                  label: 'Priority',
                  value: priority,
                  options: COMPLAINT_PRIORITIES,
                  onChange: (val) => {
                    setPriority(val);
                    setPage(1);
                  },
                },
              ]}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState variant="table" />
        ) : error ? (
          <div className="card-body">
            <ErrorState message={error} onRetry={loadComplaints} />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={complaints}
              emptyComponent={
                <EmptyState
                  title="No complaints match your filters"
                  description="Adjust search terms or clear filters to see all tickets."
                  action={
                    hasFilters && (
                      <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                        Clear Filters
                      </button>
                    )
                  }
                />
              }
            />
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
