import { Star } from 'lucide-react';

export default function StarRating({ value = 0, onChange, readOnly = false, size = 22 }) {
  return (
    <div className="star-rating" role={readOnly ? 'img' : 'radiogroup'} aria-label={`Rating ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (readOnly) {
          return (
            <Star
              key={star}
              size={size}
              fill={filled ? '#f59e0b' : 'none'}
              color={filled ? '#f59e0b' : '#cbd5e1'}
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            className={`star-btn ${filled ? 'filled' : ''}`}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
          >
            <Star size={size} fill={filled ? '#f59e0b' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
