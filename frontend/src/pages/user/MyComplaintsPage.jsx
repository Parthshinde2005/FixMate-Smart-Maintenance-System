import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Eye } from 'lucide-react';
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
import { complaintService } from '../../services/complaintService';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatDate,
  extractErrorMessage,
} from '../../constants/options';

export default function MyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await complaintService.list({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: status !== 'All' ? status : undefined,
        category: category !== 'All' ? category : undefined,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load complaints.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category]);

  useEffect(() => {
    const timer = setTimeout(loadComplaints, 250);
    return () => clearTimeout(timer);
  }, [loadComplaints]);

  function resetFilters() {
    setSearch('');
    setStatus('All');
    setCategory('All');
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
          <span className="table-sub">{row.location}</span>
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
      render: (row) => row.assignedTo?.name || <span className="table-sub">Unassigned</span>,
    },
    {
      key: 'createdAt',
      label: 'Submitted',
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: 'actions',
      label: 'Action',
      render: (row) => (
        <Link to={`/complaints/${row._id}`} className="btn btn-secondary btn-sm">
          <Eye size={14} /> View
        </Link>
      ),
    },
  ];

  const hasFilters = search || status !== 'All' || category !== 'All';

  return (
    <DashboardLayout
      title="My Complaints"
      subtitle="Search, filter, and track all maintenance requests you have submitted"
    >
      <div className="page-header">
        <div />
        <Link to="/complaints/new" className="btn btn-primary">
          <PlusCircle size={16} /> Create Complaint
        </Link>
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
                  title={hasFilters ? 'No matching complaints' : 'No complaints submitted yet'}
                  description={
                    hasFilters
                      ? 'Try clearing your search or filter selections.'
                      : 'Submit your first maintenance complaint to get started.'
                  }
                  action={
                    hasFilters ? (
                      <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                        Clear Filters
                      </button>
                    ) : (
                      <Link to="/complaints/new" className="btn btn-primary">
                        <PlusCircle size={15} /> Create Complaint
                      </Link>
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
