import { Check, XCircle } from 'lucide-react';

const STEPS = ['Pending', 'Assigned', 'In Progress', 'Resolved'];

export default function StatusTracker({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="alert-banner warning" style={{ marginBottom: 0 }}>
        <XCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Complaint Cancelled</strong> — This ticket has been closed and is no longer
          active in the maintenance queue.
        </div>
      </div>
    );
  }

  const currentIndex = STEPS.indexOf(status);

  return (
    <div className="status-tracker" aria-label={`Workflow status: ${status}`}>
      {STEPS.map((step, index) => {
        const isCompleted = index < currentIndex || status === 'Resolved';
        const isCurrent = index === currentIndex && status !== 'Resolved';
        return (
          <div
            key={step}
            className={`tracker-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
          >
            <div className="tracker-circle">
              {isCompleted ? <Check size={15} strokeWidth={3} /> : index + 1}
            </div>
            <span className="tracker-label">{step}</span>
          </div>
        );
      })}
    </div>
  );
}
