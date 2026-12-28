import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readOnly?: boolean;
}

export function StarRating({
  value,
  onChange,
  size = 'sm',
  readOnly = false,
}: StarRatingProps) {
  const iconSize = size === 'lg' ? 18 : size === 'md' ? 15 : 12;
  const interactive = !readOnly && Boolean(onChange);

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role={interactive ? 'group' : 'img'}
      aria-label={`Rating ${value} dari 5 bintang`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        if (!interactive) {
          return (
            <Star
              key={star}
              size={iconSize}
              strokeWidth={1.75}
              className={
                filled
                  ? 'fill-[#111111] text-[#111111] dark:fill-[#F5F5F5] dark:text-[#F5F5F5]'
                  : 'text-[#D4D4D4] dark:text-[#2E2E2E]'
              }
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star === value ? 0 : star)}
            className="p-0.5 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] dark:focus-visible:outline-[#F5F5F5] transition-transform hover:scale-110"
            aria-label={`Beri ${star} bintang`}
          >
            <Star
              size={iconSize}
              strokeWidth={1.75}
              className={
                filled
                  ? 'fill-[#111111] text-[#111111] dark:fill-[#F5F5F5] dark:text-[#F5F5F5]'
                  : 'text-[#CCCCCC] dark:text-[#333333] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
              }
            />
          </button>
        );
      })}
    </div>
  );
}
