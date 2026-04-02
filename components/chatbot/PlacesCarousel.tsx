'use client';

import { useRouter } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CrowdBadge } from '@/components/CrowdBadge';

export type CarouselPlace = {
  id?: string;
  name: string;
  city?: string;
  country?: string;
  crowdScore?: number;
  summary?: string;
};

type Props = {
  places: CarouselPlace[];
  className?: string;
};

export function PlacesCarousel({ places, className }: Props) {
  const router = useRouter();

  if (!places.length) return null;

  const handleClick = (p: CarouselPlace) => {
    const id = encodeURIComponent(p.id ?? p.name);
    router.push(`/place/${id}?name=${encodeURIComponent(p.name)}`);
  };

  return (
    <div
      className={cn(
        'flex w-full gap-3 overflow-x-auto py-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/20',
        className
      )}
    >
      {places.map((p, idx) => (
        <button
          key={`${p.id ?? p.name}-${idx}`}
          type="button"
          onClick={() => handleClick(p)}
          className="min-w-[210px] max-w-[260px] rounded-2xl border border-cyan-500/20 bg-slate-900/70 px-3 py-2 text-left text-xs text-white/90 hover:border-cyan-400/70 hover:bg-slate-900 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-cyan-300" />
              <p className="truncate text-[11px] font-semibold text-white">{p.name}</p>
            </div>
            {p.crowdScore != null && (
              <CrowdBadge score={p.crowdScore} size="xs" />
            )}
          </div>
          {(p.city || p.country) && (
            <p className="mt-0.5 truncate text-[10px] text-white/50">
              {[p.city, p.country].filter(Boolean).join(', ')}
            </p>
          )}
          {p.summary && (
            <p className="mt-1 line-clamp-3 text-[10px] text-white/70">
              {p.summary}
            </p>
          )}
        </button>
      ))}
    </div>
  );
}

