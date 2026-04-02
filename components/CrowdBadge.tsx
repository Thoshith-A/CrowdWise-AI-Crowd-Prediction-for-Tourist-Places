'use client';

import { cn, getCrowdColor, getCrowdLabel } from '@/lib/utils';

interface CrowdBadgeProps {
  score: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CrowdBadge({
  score,
  label,
  size = 'md',
  className,
}: CrowdBadgeProps) {
  const color = getCrowdColor(score);
  const text = label ?? getCrowdLabel(score);

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full',
        size === 'sm' && 'text-xs px-2 py-0.5',
        size === 'md' && 'text-sm px-2.5 py-1',
        size === 'lg' && 'text-base px-3 py-1.5',
        className
      )}
      style={{
        backgroundColor: `${color}20`,
        color,
        border: `1px solid ${color}40`,
      }}
    >
      {text}
    </span>
  );
}
