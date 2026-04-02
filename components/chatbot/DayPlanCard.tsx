'use client';

import { cn } from '@/lib/utils';

export type DayPlanSection = {
  time: string;
  activity: string;
  tip?: string;
  crowd?: string;
};

export type DayPlanData = {
  type: 'day_plan';
  place: string;
  sections: DayPlanSection[];
  least_crowd_windows?: string[];
  meals?: string[];
  transport?: string;
  total_duration?: string;
};

type Props = {
  data: DayPlanData;
  className?: string;
};

export function DayPlanCard({ data, className }: Props) {
  return (
    <div
      className={cn(
        'w-full rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-4 text-xs text-white/90',
        className
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] text-cyan-300/70">
            Day plan
          </p>
          <p className="text-sm font-semibold text-white">{data.place}</p>
        </div>
        {data.total_duration && (
          <span className="rounded-full bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-200">
            {data.total_duration}
          </span>
        )}
      </div>
      <div className="mt-2 space-y-2">
        {data.least_crowd_windows && data.least_crowd_windows.length > 0 && (
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-200">
              Least crowd time
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {data.least_crowd_windows.map((slot, idx) => (
                <span
                  key={`${slot}-${idx}`}
                  className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-100"
                >
                  {slot}
                </span>
              ))}
            </div>
          </div>
        )}
        {data.sections.map((s, idx) => (
          <div
            key={`${s.time}-${idx}`}
            className="flex gap-3 rounded-xl bg-slate-900/80 px-3 py-2"
          >
            <div className="mt-0.5 flex w-16 shrink-0 flex-col items-start text-[10px] text-cyan-200">
              <span className="font-semibold">{s.time}</span>
              {s.crowd && (
                <span className="mt-0.5 rounded-full bg-cyan-500/10 px-1 py-[1px] text-[9px] uppercase tracking-wide text-cyan-200">
                  {s.crowd}
                </span>
              )}
            </div>
            <div className="flex-1 space-y-1">
              <p className="text-[11px] font-medium text-white">{s.activity}</p>
              {s.tip && (
                <p className="text-[10px] text-white/60">
                  Tip: {s.tip}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
      {(data.meals?.length || data.transport) && (
        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
          {data.meals && data.meals.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-semibold text-white/80">Meals</p>
              <ul className="space-y-1 text-[10px] text-white/70">
                {data.meals.map((m, idx) => (
                  <li key={`${m}-${idx}`}>• {m}</li>
                ))}
              </ul>
            </div>
          )}
          {data.transport && (
            <div>
              <p className="mb-1 text-[11px] font-semibold text-white/80">Transport</p>
              <p className="text-[10px] text-white/70">{data.transport}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

