import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  Wrench,
  Trash2,
  XCircle,
  Play,
  CheckCircle2,
  MessageSquare,
  Star,
  Phone,
  Mail,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import PriorityBadge from '../../components/common/PriorityBadge';
import StatusTracker from '../../components/common/StatusTracker';
import ActivityTimeline from '../../components/common/ActivityTimeline';
import StarRating from '../../components/common/StarRating';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingState from '../../components/common/LoadingState';
import ErrorState from '../../components/common/ErrorState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { complaintService } from '../../services/complaintService';
import { adminService } from '../../services/adminService';
import { technicianService } from '../../services/technicianService';
import {
  COMPLAINT_PRIORITIES,
  formatDateTime,
  extractErrorMessage,
} from '../../constants/options';

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin controls
  const [selectedTech, setSelectedTech] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('Medium');
  const [assignNote, setAssignNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Technician controls
  const [workNote, setWorkNote] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [showResolveDialog, setShowResolveDialog] = useState(false);

  // User controls
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');

  const backPath =
    user?.role === 'admin'
      ? '/admin/complaints'
      : user?.role === 'technician'
        ? '/technician/complaints'
        : '/complaints';

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await complaintService.getById(id);
      setComplaint(data.complaint);
      setHistory(data.history || []);
      setSelectedTech(data.complaint.assignedTo?._id || '');
      setSelectedPriority(data.complaint.priority || 'Medium');

      if (user?.role === 'admin') {
        const techData = await adminService.getTechnicians({ activeOnly: 'true' });
        setTechnicians(techData.technicians || []);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load complaint details.'));
    } finally {
      setLoading(false);
    }
  }, [id, user?.role]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  async function handleAssign() {
    if (!selectedTech) {
      toast.warning('Please select a technician.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await adminService.assignTechnician(id, selectedTech, assignNote.trim());
      toast.success(res.message);
      setAssignNote('');
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handlePriorityChange() {
    setActionLoading(true);
    try {
      const res = await adminService.updatePriority(id, selectedPriority);
      toast.success(res.message);
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAdminStatusUpdate(nextStatus) {
    setActionLoading(true);
    try {
      const res = await adminService.updateStatus(id, {
        status: nextStatus,
        resolutionNotes: nextStatus === 'Resolved' ? resolutionNotes.trim() : undefined,
      });
      toast.success(res.message);
      setShowResolveDialog(false);
      setResolutionNotes('');
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleTechnicianStart() {
    setActionLoading(true);
    try {
      const res = await technicianService.updateStatus(id, {
        status: 'In Progress',
        note: 'Technician started on-site work.',
      });
      toast.success(res.message);
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleTechnicianResolve() {
    if (resolutionNotes.trim().length < 5) {
      toast.warning('Please provide resolution notes (at least 5 characters).');
      return;
    }
    setActionLoading(true);
    try {
      const res = await technicianService.updateStatus(id, {
        status: 'Resolved',
        resolutionNotes: resolutionNotes.trim(),
      });
      toast.success(res.message);
      setShowResolveDialog(false);
      setResolutionNotes('');
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAddWorkNote(e) {
    e.preventDefault();
    if (workNote.trim().length < 3) {
      toast.warning('Work note must be at least 3 characters.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await technicianService.addNote(id, workNote.trim());
      toast.success(res.message);
      setWorkNote('');
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    setActionLoading(true);
    try {
      const res = await complaintService.cancel(id, cancelReason.trim());
      toast.success(res.message);
      setShowCancelDialog(false);
      setCancelReason('');
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDelete() {
    setActionLoading(true);
    try {
      const res = await complaintService.remove(id);
      toast.success(res.message);
      navigate(backPath, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    if (!rating) {
      toast.warning('Please select a star rating between 1 and 5.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await complaintService.submitFeedback(id, {
        rating,
        comment: feedbackComment.trim(),
      });
      toast.success(res.message);
      await loadDetails();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <DashboardLayout title="Complaint Details" subtitle="Loading ticket details...">
        <LoadingState />
      </DashboardLayout>
    );
  }

  if (error || !complaint) {
    return (
      <DashboardLayout title="Complaint Details">
        <div style={{ marginBottom: 16 }}>
          <Link to={backPath} className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} /> Back to list
          </Link>
        </div>
        <ErrorState message={error || 'Complaint not found.'} onRetry={loadDetails} />
      </DashboardLayout>
    );
  }

  const isTerminal = ['Resolved', 'Cancelled'].includes(complaint.status);
  const canUserCancel =
    user?.role === 'user' && ['Pending', 'Assigned'].includes(complaint.status);
  const canUserDelete =
    user?.role === 'user' && ['Pending', 'Cancelled'].includes(complaint.status);
  const canAdminCancel = user?.role === 'admin' && !isTerminal;
  const isAssignedTech =
    user?.role === 'technician' &&
    complaint.assignedTo?._id === user?._id;

  return (
    <DashboardLayout
      title={complaint.ticketId}
      subtitle="Full ticket overview, workflow actions & activity audit log"
    >
      <div className="page-header" style={{ marginBottom: 16 }}>
        <Link to={backPath} className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back
        </Link>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {(canUserCancel || canAdminCancel) && (
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
              onClick={() => setShowCancelDialog(true)}
            >
              <XCircle size={15} /> Cancel Complaint
            </button>
          )}
          {(canUserDelete || user?.role === 'admin') && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 size={15} /> Delete
            </button>
          )}
        </div>
      </div>

      {/* Workflow progress bar */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <StatusTracker status={complaint.status} />
        </div>
      </div>

      <div className="two-col-grid">
        {/* Left Column: Main details + Resolution + Feedback + History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className="ticket-id">{complaint.ticketId}</span>
                  <StatusBadge status={complaint.status} />
                  <PriorityBadge priority={complaint.priority} />
                  <span className="category-chip">{complaint.category}</span>
                </div>
                <h2 style={{ fontSize: 20, marginTop: 4 }}>{complaint.title}</h2>
              </div>
            </div>
            <div className="card-body">
              <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                {complaint.description}
              </p>

              <div
                className="detail-meta-grid"
                style={{ marginTop: 20, paddingTop: 18, borderTop: '1px solid var(--border-color)' }}
              >
                <div className="detail-meta-item">
                  <label>
                    <MapPin size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Location
                  </label>
                  <span>{complaint.location}</span>
                </div>
                <div className="detail-meta-item">
                  <label>
                    <Calendar size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Submitted On
                  </label>
                  <span>{formatDateTime(complaint.createdAt)}</span>
                </div>
                {complaint.resolvedAt && (
                  <div className="detail-meta-item">
                    <label>Resolved On</label>
                    <span>{formatDateTime(complaint.resolvedAt)}</span>
                  </div>
                )}
                <div className="detail-meta-item">
                  <label>Last Updated</label>
                  <span>{formatDateTime(complaint.updatedAt)}</span>
                </div>
              </div>

              {complaint.imageUrl && (
                <div className="complaint-image-frame">
                  <img src={complaint.imageUrl} alt="Complaint attachment" />
                </div>
              )}

              {complaint.resolutionNotes && (
                <div className="alert-banner success" style={{ marginTop: 18, marginBottom: 0 }}>
                  <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <strong style={{ display: 'block', marginBottom: 2 }}>Resolution Notes</strong>
                    <span>{complaint.resolutionNotes}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Feedback Card (Resident view/submit or Admin/Tech read-only) */}
          {complaint.status === 'Resolved' && (
            <div className="card">
              <div className="card-header">
                <h3>Resident Feedback</h3>
                {complaint.feedbackRating && (
                  <span className="badge badge-resolved">
                    <Star size={12} fill="currentColor" /> {complaint.feedbackRating} / 5
                  </span>
                )}
              </div>
              <div className="card-body">
                {complaint.feedbackRating ? (
                  <div>
                    <StarRating value={complaint.feedbackRating} readOnly />
                    {complaint.feedbackComment && (
                      <p style={{ marginTop: 10, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                        &ldquo;{complaint.feedbackComment}&rdquo;
                      </p>
                    )}
                    <p className="table-sub" style={{ marginTop: 8 }}>
                      Submitted on {formatDateTime(complaint.feedbackSubmittedAt)}
                    </p>
                  </div>
                ) : user?.role === 'user' ? (
                  <form onSubmit={handleFeedbackSubmit}>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>
                      Your issue has been resolved! How satisfied are you with the service?
                    </p>
                    <div style={{ marginBottom: 14 }}>
                      <StarRating value={rating} onChange={setRating} size={28} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="feedbackComment" className="form-label">
                        Comment (optional)
                      </label>
                      <textarea
                        id="feedbackComment"
                        className="form-control"
                        rows={3}
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Share feedback about speed, quality, or technician helpfulness..."
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={actionLoading || !rating}>
                      {actionLoading && <span className="spinner" />}
                      <span>Submit Feedback</span>
                    </button>
                  </form>
                ) : (
                  <p className="table-sub">Resident has not submitted feedback yet.</p>
                )}
              </div>
            </div>
          )}

          {/* Activity History */}
          <div className="card">
            <div className="card-header">
              <h3>Activity History</h3>
              <span className="table-sub">{history.length} events</span>
            </div>
            <div className="card-body">
              <ActivityTimeline history={history} />
            </div>
          </div>
        </div>

        {/* Right Column: People & Role Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Resident Info */}
          <div className="card">
            <div className="card-header">
              <h3>Resident</h3>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                <User size={15} color="var(--color-primary)" />
                {complaint.createdBy?.name || 'Unknown'}
              </strong>
              {complaint.createdBy?.email && (
                <span className="table-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={13} /> {complaint.createdBy.email}
                </span>
              )}
              {complaint.createdBy?.phone && (
                <span className="table-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={13} /> {complaint.createdBy.phone}
                </span>
              )}
              {complaint.createdBy?.unit && (
                <span className="category-chip" style={{ width: 'fit-content', marginTop: 4 }}>
                  {complaint.createdBy.unit}
                </span>
              )}
            </div>
          </div>

          {/* Assigned Technician Info */}
          <div className="card">
            <div className="card-header">
              <h3>Assigned Technician</h3>
            </div>
            <div className="card-body">
              {complaint.assignedTo ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15 }}>
                    <Wrench size={15} color="var(--color-primary)" />
                    {complaint.assignedTo.name}
                  </strong>
                  <span className="table-sub">
                    {complaint.assignedTo.specialization || 'General Maintenance'}
                  </span>
                  {complaint.assignedTo.phone && (
                    <span className="table-sub" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Phone size={13} /> {complaint.assignedTo.phone}
                    </span>
                  )}
                </div>
              ) : (
                <p className="table-sub">No technician assigned yet. Pending administrator review.</p>
              )}
            </div>
          </div>

          {/* Admin Actions Panel */}
          {user?.role === 'admin' && !isTerminal && (
            <div className="card">
              <div className="card-header">
                <h3>Admin Controls</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label className="form-label" htmlFor="assignTechSelect" style={{ display: 'block', marginBottom: 6 }}>
                    {complaint.assignedTo ? 'Reassign Technician' : 'Assign Technician'}
                  </label>
                  <select
                    id="assignTechSelect"
                    className="form-control"
                    value={selectedTech}
                    onChange={(e) => setSelectedTech(e.target.value)}
                  >
                    <option value="">Select active technician...</option>
                    {technicians.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.specialization || 'General'}) — {t.workload?.active || 0} active
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Optional assignment note..."
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    style={{ marginTop: 8 }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-block"
                    style={{ marginTop: 10 }}
                    onClick={handleAssign}
                    disabled={actionLoading || !selectedTech}
                  >
                    {actionLoading ? <span className="spinner" /> : <Wrench size={15} />}
                    <span>{complaint.assignedTo ? 'Reassign' : 'Assign Technician'}</span>
                  </button>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
                  <label className="form-label" htmlFor="prioritySelect" style={{ display: 'block', marginBottom: 6 }}>
                    Update Priority
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      id="prioritySelect"
                      className="form-control"
                      value={selectedPriority}
                      onChange={(e) => setSelectedPriority(e.target.value)}
                    >
                      {COMPLAINT_PRIORITIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handlePriorityChange}
                      disabled={actionLoading || selectedPriority === complaint.priority}
                    >
                      Save
                    </button>
                  </div>
                </div>

                {complaint.status === 'Assigned' && (
                  <button
                    type="button"
                    className="btn btn-accent btn-block"
                    onClick={() => handleAdminStatusUpdate('In Progress')}
                    disabled={actionLoading}
                  >
                    <Play size={15} /> Move to In Progress
                  </button>
                )}

                {complaint.status === 'In Progress' && (
                  <button
                    type="button"
                    className="btn btn-success btn-block"
                    onClick={() => setShowResolveDialog(true)}
                    disabled={actionLoading}
                  >
                    <CheckCircle2 size={15} /> Mark as Resolved
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Technician Actions Panel */}
          {isAssignedTech && !isTerminal && (
            <div className="card">
              <div className="card-header">
                <h3>Technician Actions</h3>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {complaint.status === 'Assigned' && (
                  <button
                    type="button"
                    className="btn btn-accent btn-block"
                    onClick={handleTechnicianStart}
                    disabled={actionLoading}
                  >
                    <Play size={15} /> Start Work (In Progress)
                  </button>
                )}
                {complaint.status === 'In Progress' && (
                  <button
                    type="button"
                    className="btn btn-success btn-block"
                    onClick={() => setShowResolveDialog(true)}
                    disabled={actionLoading}
                  >
                    <CheckCircle2 size={15} /> Mark as Resolved
                  </button>
                )}

                <form onSubmit={handleAddWorkNote} style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
                  <label htmlFor="workNote" className="form-label" style={{ display: 'block', marginBottom: 6 }}>
                    Add Work Note
                  </label>
                  <textarea
                    id="workNote"
                    className="form-control"
                    rows={3}
                    placeholder="Record inspection findings, parts ordered, or progress update..."
                    value={workNote}
                    onChange={(e) => setWorkNote(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-secondary btn-block"
                    style={{ marginTop: 8 }}
                    disabled={actionLoading || workNote.trim().length < 3}
                  >
                    <MessageSquare size={15} /> Post Work Note
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Resolve Dialog */}
      <ConfirmDialog
        isOpen={showResolveDialog}
        title="Resolve Complaint"
        variant="success"
        confirmLabel="Mark Resolved"
        loading={actionLoading}
        onClose={() => setShowResolveDialog(false)}
        onConfirm={() =>
          user?.role === 'technician'
            ? handleTechnicianResolve()
            : handleAdminStatusUpdate('Resolved')
        }
      >
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="resolutionNotes" className="form-label">
            Resolution Notes <span className="form-required">*</span>
          </label>
          <textarea
            id="resolutionNotes"
            className="form-control"
            rows={4}
            placeholder="Describe the repair performed, parts replaced, and verification steps..."
            value={resolutionNotes}
            onChange={(e) => setResolutionNotes(e.target.value)}
          />
          <span className="form-hint">Residents will see these notes before leaving feedback.</span>
        </div>
      </ConfirmDialog>

      {/* Cancel Dialog */}
      <ConfirmDialog
        isOpen={showCancelDialog}
        title="Cancel Complaint"
        message={`Are you sure you want to cancel ticket ${complaint.ticketId}?`}
        confirmLabel="Cancel Complaint"
        variant="danger"
        loading={actionLoading}
        onClose={() => setShowCancelDialog(false)}
        onConfirm={handleCancel}
      >
        <div className="form-group" style={{ marginTop: 12, marginBottom: 0 }}>
          <label htmlFor="cancelReason" className="form-label">
            Reason (optional)
          </label>
          <input
            id="cancelReason"
            className="form-control"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g. Issue resolved itself / duplicate report"
          />
        </div>
      </ConfirmDialog>

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Complaint"
        message={`This will permanently delete ${complaint.ticketId} and its activity history. This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        loading={actionLoading}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
      />
    </DashboardLayout>
  );
}
