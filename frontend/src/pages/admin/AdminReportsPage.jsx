import { useCallback, useEffect, useState } from 'react';
import { Download, Star, CheckCircle2, ClipboardList, Timer } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/common/StatCard';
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
import { useToast } from '../../context/ToastContext';
import { COMPLAINT_CATEGORIES, extractErrorMessage } from '../../constants/options';

export default function AdminReportsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await adminService.getReports({
        category: category !== 'All' ? category : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setData(result);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load reports.'));
    } finally {
      setLoading(false);
    }
  }, [category, startDate, endDate]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  async function handleExport() {
    setExporting(true);
    try {
      await adminService.exportReportsCsv({
        category: category !== 'All' ? category : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      toast.success('CSV report downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to export CSV report.'));
    } finally {
      setExporting(false);
    }
  }

  const techColumns = [
    {
      key: 'name',
      label: 'Technician',
      render: (row) => (
        <div>
          <span className="table-title">{row.name}</span>
          <span className="table-sub">{row.specialization || 'General'}</span>
        </div>
      ),
    },
    { key: 'totalAssigned', label: 'Total Assigned' },
    {
      key: 'inProgress',
      label: 'In Progress',
      render: (row) => <span className="badge badge-in-progress">{row.inProgress}</span>,
    },
    {
      key: 'resolved',
      label: 'Resolved',
      render: (row) => <span className="badge badge-resolved">{row.resolved}</span>,
    },
    {
      key: 'avgRating',
      label: 'Avg Rating',
      render: (row) =>
        row.avgRating ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
            <Star size={14} fill="#f59e0b" color="#f59e0b" />
            {row.avgRating} / 5
          </span>
        ) : (
          <span className="table-sub">—</span>
        ),
    },
  ];

  return (
    <DashboardLayout
      title="Reports & Analytics"
      subtitle="Filter complaint statistics and export CSV reports from live database records"
    >
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <div className="filter-panel">
              <select
                className="filter-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="All">All Categories</option>
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="date"
                className="filter-select"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Start date"
              />
              <input
                type="date"
                className="filter-select"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="End date"
              />
              {(category !== 'All' || startDate || endDate) && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setCategory('All');
                    setStartDate('');
                    setEndDate('');
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleExport}
              disabled={exporting}
            >
              {exporting ? <span className="spinner" /> : <Download size={15} />}
              <span>Export CSV Report</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadReports} />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard label="Total Complaints" value={data.summary.total} icon={ClipboardList} tone="blue" />
            <StatCard
              label="Resolved Rate"
              value={
                data.summary.total
                  ? `${Math.round((data.summary.resolved / data.summary.total) * 100)}%`
                  : '0%'
              }
              subtitle={`${data.summary.resolved} resolved`}
              icon={CheckCircle2}
              tone="green"
            />
            <StatCard
              label="Avg Resolution Time"
              value={
                data.summary.avgResolutionHours !== null
                  ? `${data.summary.avgResolutionHours}h`
                  : '—'
              }
              icon={Timer}
              tone="sky"
            />
            <StatCard
              label="Satisfaction Rating"
              value={data.summary.avgRating ? `${data.summary.avgRating}/5` : '—'}
              subtitle={`${data.summary.feedbackCount} feedback response(s)`}
              icon={Star}
              tone="amber"
            />
          </div>

          <div className="charts-grid">
            <div className="card chart-span-6">
              <div className="card-header">
                <h3>Status Breakdown</h3>
              </div>
              <div className="card-body">
                <StatusDonutChart data={data.charts.statusBreakdown} />
              </div>
            </div>
            <div className="card chart-span-6">
              <div className="card-header">
                <h3>Category Breakdown</h3>
              </div>
              <div className="card-body">
                <CategoryBarChart data={data.charts.categoryBreakdown} />
              </div>
            </div>
            <div className="card chart-span-12">
              <div className="card-header">
                <h3>Monthly Trends</h3>
              </div>
              <div className="card-body">
                <MonthlyTrendChart data={data.charts.monthlyTrends} />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3>Technician Performance</h3>
                <p>Assignment totals, completions, and resident ratings</p>
              </div>
            </div>
            <DataTable
              columns={techColumns}
              data={data.technicianPerformance}
              emptyComponent={
                <EmptyState
                  title="No technician performance data"
                  description="Assign complaints to technicians to populate performance analytics."
                />
              }
            />
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
