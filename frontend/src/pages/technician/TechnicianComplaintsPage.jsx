import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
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
import { technicianService } from '../../services/technicianService';
import {
  COMPLAINT_CATEGORIES,
  formatDate,
  extractErrorMessage,
} from '../../constants/options';

export default function TechnicianComplaintsPage({ mode = 'assigned' }) {
  const isHistory = mode === 'history';
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(isHistory ? 'Resolved' : 'All');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setStatus(isHistory ? 'Resolved' : 'All');
    setPage(1);
  }, [isHistory]);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await technicianService.getComplaints({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: isHistory ? 'Resolved' : status !== 'All' ? status : undefined,
        category: category !== 'All' ? category : undefined,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load assigned complaints.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category, isHistory]);

  useEffect(() => {
    const timer = setTimeout(loadJobs, 250);
    return () => clearTimeout(timer);
  }, [loadJobs]);

  const columns = [
    {
      key: 'ticketId',
      label: 'Ticket',
      render: (row) => <span className="ticket-id">{row.ticketId}</span>,
    },
    {
      key: 'title',
      label: 'Issue & Location',
      render: (row) => (
        <div>
          <span className="table-title">{row.title}</span>
          <span className="table-sub">{row.location}</span>
        </div>
      ),
    },
    {
      key: 'resident',
      label: 'Resident',
      render: (row) => (
        <div>
          <span className="table-title">{row.createdBy?.name || '—'}</span>
          <span className="table-sub">{row.createdBy?.phone || row.createdBy?.unit || ''}</span>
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
      key: 'date',
      label: isHistory ? 'Resolved' : 'Assigned',
      render: (row) => formatDate(isHistory ? row.resolvedAt : row.updatedAt),
    },
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <Link to={`/complaints/${row._id}`} className="btn btn-secondary btn-sm">
          <Eye size={14} /> Open
        </Link>
      ),
    },
  ];

  return (
    <DashboardLayout
      title={isHistory ? 'Completed Work History' : 'Assigned Jobs'}
      subtitle={
        isHistory
          ? 'Review complaints you have resolved and resident ratings'
          : 'Start assigned work, post progress notes, and mark issues resolved'
      }
    >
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
              showReset={Boolean(search || category !== 'All' || (!isHistory && status !== 'All'))}
              onReset={() => {
                setSearch('');
                setCategory('All');
                setStatus(isHistory ? 'Resolved' : 'All');
                setPage(1);
              }}
              filters={[
                ...(!isHistory
                  ? [
                      {
                        key: 'status',
                        label: 'Status',
                        value: status,
                        options: ['Assigned', 'In Progress', 'Resolved'],
                        onChange: (val) => {
                          setStatus(val);
                          setPage(1);
                        },
                      },
                    ]
                  : []),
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
            <ErrorState message={error} onRetry={loadJobs} />
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={complaints}
              emptyComponent={
                <EmptyState
                  title={isHistory ? 'No completed work yet' : 'No assigned jobs found'}
                  description={
                    isHistory
                      ? 'Resolved complaints will appear here with resident feedback.'
                      : 'Complaints assigned to you by administrators will appear here.'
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
