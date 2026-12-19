import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Wrench,
  CheckCircle2,
  Star,
  ArrowRight,
  Clock,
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
import { technicianService } from '../../services/technicianService';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../constants/options';

export default function TechnicianDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await technicianService.getDashboard();
      setData(result);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load technician dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <DashboardLayout title="Technician Dashboard" subtitle="Loading your assigned workload...">
        <LoadingState />
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout title="Technician Dashboard">
        <ErrorState message={error} onRetry={loadDashboard} />
      </DashboardLayout>
    );
  }

  const { summary, charts, activeComplaints } = data;

  return (
    <DashboardLayout
      title="Technician Dashboard"
      subtitle={`${user?.name}${user?.specialization ? ` · ${user.specialization}` : ''}`}
    >
      <div className="stats-grid">
        <StatCard
          label="Active Workload"
          value={summary.activeWorkload}
          subtitle={`${summary.assigned} awaiting start`}
          icon={Wrench}
          tone="sky"
        />
        <StatCard
          label="In Progress"
          value={summary.inProgress}
          subtitle="Currently working on"
          icon={Clock}
          tone="purple"
        />
        <StatCard
          label="Resolved Jobs"
          value={summary.resolved}
          subtitle={`Out of ${summary.total} assigned`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Average Rating"
          value={summary.avgRating ? `${summary.avgRating}/5` : '—'}
          subtitle={
            summary.feedbackCount
              ? `${summary.feedbackCount} resident review(s)`
              : 'No ratings yet'
          }
          icon={Star}
          tone="amber"
        />
      </div>

      <div className="charts-grid">
        <div className="card chart-span-7">
          <div className="card-header">
            <div>
              <h3>Monthly Workload</h3>
              <p>Assigned vs resolved complaints over the last 6 months</p>
            </div>
          </div>
          <div className="card-body">
            <MonthlyTrendChart data={charts.monthlyTrends} />
          </div>
        </div>
        <div className="card chart-span-5">
          <div className="card-header">
            <div>
              <h3>Job Status</h3>
              <p>Personal complaint distribution</p>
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
            <h3>Active Assigned Complaints</h3>
            <p>Jobs ready to start or currently in progress</p>
          </div>
          <Link to="/technician/complaints" className="btn btn-secondary btn-sm">
            <span>View All Assigned</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="card-body">
          {activeComplaints.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="All caught up!"
              description="You have no active assigned complaints at the moment."
            />
          ) : (
            <div className="cards-grid">
              {activeComplaints.map((item) => (
                <ComplaintCard key={item._id} complaint={item} detailBasePath="/complaints" />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
