export function LoadingState({ variant = 'dashboard' }) {
  if (variant === 'table') {
    return (
      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton" style={{ height: 42, width: '100%' }} />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="stats-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton" style={{ height: 108 }} />
        ))}
      </div>
      <div className="charts-grid">
        <div className="skeleton chart-span-7" style={{ height: 320 }} />
        <div className="skeleton chart-span-5" style={{ height: 320 }} />
      </div>
      <div className="skeleton" style={{ height: 220 }} />
    </div>
  );
}

export default LoadingState;
