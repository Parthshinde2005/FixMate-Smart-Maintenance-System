import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({
  title = 'Unable to load data',
  message = 'Please check your connection and try again.',
  onRetry,
}) {
  return (
    <div className="card">
      <div className="state-box">
        <div className="state-icon error">
          <AlertTriangle size={24} />
        </div>
        <h3>{title}</h3>
        <p>{message}</p>
        {onRetry && (
          <button type="button" className="btn btn-secondary" onClick={onRetry} style={{ marginTop: 6 }}>
            <RefreshCw size={15} />
            <span>Retry</span>
          </button>
        )}
      </div>
    </div>
  );
}
