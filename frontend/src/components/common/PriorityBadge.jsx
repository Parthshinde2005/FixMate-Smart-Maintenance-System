export default function PriorityBadge({ priority }) {
  const key = (priority || 'Medium').toLowerCase();
  return <span className={`badge priority-${key}`}>{priority}</span>;
}
