import { MapPin, Calendar, UserCheck, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import { formatDate } from '../../constants/options';

export default function ComplaintCard({ complaint, detailBasePath = '/complaints' }) {
  return (
    <article className="complaint-card">
      <div className="complaint-card-top">
        <span className="ticket-id">{complaint.ticketId}</span>
        <StatusBadge status={complaint.status} />
      </div>

      <div>
        <h4>{complaint.title}</h4>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <span className="category-chip">{complaint.category}</span>
          <PriorityBadge priority={complaint.priority} />
        </div>
      </div>

      <div className="complaint-card-meta">
        <span>
          <MapPin size={13} />
          {complaint.location}
        </span>
        <span>
          <Calendar size={13} />
          {formatDate(complaint.createdAt)}
        </span>
        {complaint.assignedTo?.name && (
          <span>
            <UserCheck size={13} />
            {complaint.assignedTo.name}
          </span>
        )}
      </div>

      <div className="complaint-card-footer">
        <span className="table-sub">
          {complaint.feedbackRating ? `Rated ${complaint.feedbackRating}/5` : 'Track updates'}
        </span>
        <Link
          to={`${detailBasePath}/${complaint._id}`}
          className="btn btn-secondary btn-sm"
        >
          <span>View Details</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}
