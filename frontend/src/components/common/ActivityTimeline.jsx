import {
  FilePlus2,
  UserCheck,
  RefreshCw,
  Flag,
  MessageSquare,
  XCircle,
  Star,
} from 'lucide-react';
import { formatDateTime } from '../../constants/options';

const ACTION_META = {
  COMPLAINT_CREATED: { label: 'Complaint Created', icon: FilePlus2 },
  TECHNICIAN_ASSIGNED: { label: 'Technician Assigned', icon: UserCheck },
  TECHNICIAN_REASSIGNED: { label: 'Technician Reassigned', icon: UserCheck },
  STATUS_UPDATED: { label: 'Status Updated', icon: RefreshCw },
  PRIORITY_UPDATED: { label: 'Priority Updated', icon: Flag },
  WORK_NOTE_ADDED: { label: 'Work Note Added', icon: MessageSquare },
  COMPLAINT_CANCELLED: { label: 'Complaint Cancelled', icon: XCircle },
  FEEDBACK_SUBMITTED: { label: 'Feedback Submitted', icon: Star },
};

export default function ActivityTimeline({ history = [] }) {
  if (!history.length) {
    return (
      <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
        No activity recorded yet.
      </p>
    );
  }

  return (
    <div className="timeline">
      {history.map((item) => {
        const meta = ACTION_META[item.action] || {
          label: item.action,
          icon: RefreshCw,
        };
        const Icon = meta.icon;
        const actorRole = item.updatedBy?.role === 'user' ? 'Resident' : item.updatedBy?.role;

        return (
          <div key={item._id} className="timeline-item">
            <div className="timeline-dot">
              <Icon size={12} />
            </div>
            <div className="timeline-content">
              <div className="timeline-header">
                <strong>
                  {meta.label}
                  {item.oldStatus && item.newStatus && item.oldStatus !== item.newStatus && (
                    <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>
                      {' '}({item.oldStatus} → {item.newStatus})
                    </span>
                  )}
                </strong>
                <span className="timeline-meta">{formatDateTime(item.createdAt)}</span>
              </div>
              {item.note && <div className="timeline-note">{item.note}</div>}
              {item.updatedBy?.name && (
                <div className="timeline-meta" style={{ marginTop: 4 }}>
                  By {item.updatedBy.name} ({actorRole})
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
