import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  UserCheck,
  Loader,
  CheckCircle2,
  Wrench,
  Timer,
  ArrowRight,
  Eye,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import DataTable from '../../components/common/DataTable';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import {
  StatusDonutChart,
  CategoryBarChart,
  MonthlyTrendChart,
} from '../../components/charts/AnalyticsCharts';
import { adminService } from '../../services/adminService';
import { formatDate, extractErrorMessage } from '../../constants/options';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await adminService.getDashboard();
      setData(result);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <DashboardLayout title="Admin Dashboard" subtitle="Loading live facility metrics...">
        <LoadingState />
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <ErrorState message={error} onRetry={loadDashboard} />
      </DashboardLayout>
    );
  }

  const { summary, charts, recentComplaints, technicianWorkload } = data;

  const recentColumns = [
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
            {row.createdBy?.name} · {row.location}
          </span>
        </div>
      ),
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
      label: 'Date',
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: 'action',
      label: '',
      render: (row) => (
        <Link to={`/complaints/${row._id}`} className="btn btn-secondary btn-sm">
          <Eye size={14} /> View
        </Link>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="Real-time operational overview across all residents and technicians"
    >
      <div className="stats-grid">
        <StatCard label="Total Complaints" value={summary.total} subtitle={`${summary.totalUsers} registered residents`} icon={ClipboardList} tone="blue" />
        <StatCard label="Pending" value={summary.pending} subtitle="Needs assignment" icon={Clock} tone="amber" />
        <StatCard label="Assigned" value={summary.assigned} subtitle="Queued with technicians" icon={UserCheck} tone="sky" />
        <StatCard label="In Progress" value={summary.inProgress} subtitle="Actively being repaired" icon={Loader} tone="purple" />
        <StatCard label="Resolved" value={summary.resolved} subtitle={summary.avgRating ? `Avg rating ${summary.avgRating}/5` : 'Completed tickets'} icon={CheckCircle2} tone="green" />
        <StatCard label="Technicians" value={summary.totalTechnicians} subtitle={`${summary.activeTechnicians} active staff`} icon={Wrench} tone="slate" />
        <StatCard
          label="Avg Resolution"
          value={summary.avgResolutionHours !== null ? `${summary.avgResolutionHours}h` : '—'}
          subtitle={
            summary.resolvedWithTimestamp
              ? `Across ${summary.resolvedWithTimestamp} resolved ticket(s)`
              : 'No resolved timing data yet'
          }
          icon={Timer}
          tone="sky"
        />
      </div>

      <div className="charts-grid">
        <div className="card chart-span-7">
          <div className="card-header">
            <div>
              <h3>Monthly Complaint Trends</h3>
              <p>Reported vs resolved complaints over the last 6 months</p>
            </div>
          </div>
          <div className="card-body">
            <MonthlyTrendChart data={charts.monthlyTrends} />
          </div>
        </div>

        <div className="card chart-span-5">
          <div className="card-header">
            <div>
              <h3>Complaints by Status</h3>
              <p>Current lifecycle breakdown</p>
            </div>
          </div>
          <div className="card-body">
            <StatusDonutChart data={charts.statusBreakdown} />
          </div>
        </div>

        <div className="card chart-span-7">
          <div className="card-header">
            <div>
              <h3>Complaints by Category</h3>
              <p>Most frequent maintenance categories</p>
            </div>
          </div>
          <div className="card-body">
            <CategoryBarChart data={charts.categoryBreakdown} />
          </div>
        </div>

        <div className="card chart-span-5">
          <div className="card-header">
            <div>
              <h3>Technician Workload</h3>
              <p>Live active &amp; completed jobs per technician</p>
            </div>
            <Link to="/admin/technicians" className="btn btn-ghost btn-sm">
              Manage <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            {technicianWorkload.length === 0 ? (
              <EmptyState title="No technicians yet" description="Add technicians to start dispatching tickets." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {technicianWorkload.map((tech) => (
                  <div
                    key={tech._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-subtle)',
                    }}
                  >
                    <div>
                      <strong style={{ display: 'block', fontSize: 13.5 }}>{tech.name}</strong>
                      <span className="table-sub">{tech.specialization}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className="badge badge-assigned">{tech.active} active</span>
                      <span className="badge badge-resolved">{tech.resolved} done</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3>Recent Complaints</h3>
            <p>Newest submissions across the facility</p>
          </div>
          <Link to="/admin/complaints" className="btn btn-secondary btn-sm">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        <DataTable
          columns={recentColumns}
          data={recentComplaints}
          emptyComponent={
            <EmptyState
              title="No complaints yet"
              description="Submitted resident complaints will appear here."
            />
          }
        />
      </div>
    </DashboardLayout>
  );
}
