import { RotateCcw } from 'lucide-react';

export default function FilterPanel({ filters = [], onReset, showReset = false }) {
  return (
    <div className="filter-panel">
      {filters.map((filter) => (
        <select
          key={filter.key}
          className="filter-select"
          value={filter.value}
          onChange={(e) => filter.onChange(e.target.value)}
          aria-label={filter.label}
        >
          <option value="All">{filter.allLabel || `All ${filter.label}`}</option>
          {filter.options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const label = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={val} value={val}>
                {label}
              </option>
            );
          })}
        </select>
      ))}
      {showReset && onReset && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
}
