export default function StatusBadge({ status }) {
  const key = (status || 'Pending').toLowerCase().replace(/\s+/g, '-');
  return (
    <span className={`badge badge-${key}`}>
      <span className="badge-dot" />
      {status}
    </span>
  );
}
