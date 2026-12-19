import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Loader,
  CheckCircle2,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
import ComplaintCard from '../../components/common/ComplaintCard';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import {
  StatusDonutChart,
  MonthlyTrendChart,
} from '../../components/charts/AnalyticsCharts';
import { complaintService } from '../../services/complaintService';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../constants/options';

export default function UserDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await complaintService.getDashboard();
      setData(result);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <DashboardLayout title="Resident Dashboard" subtitle={`Welcome back, ${user?.name || ''}`}>
        <LoadingState />
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Resident Dashboard">
        <ErrorState message={error} onRetry={loadDashboard} />
      </DashboardLayout>
    );
  }

  const { summary, charts, recentComplaints } = data;

  return (
    <DashboardLayout
      title="Resident Dashboard"
      subtitle={`Welcome back, ${user?.name}${user?.unit ? ` · ${user.unit}` : ''}`}
    >
      <div className="stats-grid">
        <StatCard
          label="Total Complaints"
          value={summary.total}
          subtitle="All submitted tickets"
          icon={ClipboardList}
          tone="blue"
        />
        <StatCard
          label="Pending"
          value={summary.pending}
          subtitle="Awaiting assignment"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="In Progress"
          value={summary.inProgress + summary.assigned}
          subtitle={`${summary.assigned} assigned · ${summary.inProgress} active`}
          icon={Loader}
          tone="purple"
        />
        <StatCard
          label="Resolved"
          value={summary.resolved}
          subtitle="Completed repairs"
          icon={CheckCircle2}
          tone="green"
        />
      </div>

      <div className="charts-grid">
        <div className="card chart-span-7">
          <div className="card-header">
            <div>
              <h3>Complaint Trends</h3>
              <p>Your reported vs resolved issues over the last 6 months</p>
            </div>
          </div>
          <div className="card-body">
            <MonthlyTrendChart data={charts.monthlyTrends} />
          </div>
        </div>

        <div className="card chart-span-5">
          <div className="card-header">
            <div>
              <h3>By Status</h3>
              <p>Current distribution of your tickets</p>
            </div>
          </div>
          <div className="card-body">
            <StatusDonutChart data={charts.statusBreakdown} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3>Recent Complaints</h3>
            <p>Latest maintenance requests you raised</p>
          </div>
          <Link to="/complaints" className="btn btn-secondary btn-sm">
            <span>View All</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="card-body">
          {recentComplaints.length === 0 ? (
            <EmptyState
              title="No complaints yet"
              description="Spotted a maintenance issue? Submit your first complaint and track its progress live."
              action={
                <Link to="/complaints/new" className="btn btn-primary">
                  <PlusCircle size={15} /> Create Complaint
                </Link>
              }
            />
          ) : (
            <div className="cards-grid">
              {recentComplaints.map((item) => (
                <ComplaintCard key={item._id} complaint={item} detailBasePath="/complaints" />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
