'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';
import { getCrowdColor } from '@/lib/utils';

export interface HourlyItem {
  hour: number;
  score: number;
}

interface HourlyCrowdChartProps {
  data: HourlyItem[];
  bestTimes?: string[];
  currentHour?: number;
  className?: string;
}

function parseBestTimeRange(range: string): number[] {
  const match = range.match(/(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})/);
  if (!match) return [];
  const [, sh, sm, eh, em] = match;
  const start = parseInt(sh ?? '0', 10) + parseInt(sm ?? '0', 10) / 60;
  const end = parseInt(eh ?? '0', 10) + parseInt(em ?? '0', 10) / 60;
  const hours: number[] = [];
  for (let h = Math.floor(start); h <= Math.ceil(end); h++) hours.push(h);
  return hours;
}

export function HourlyCrowdChart({
  data,
  bestTimes = [],
  currentHour,
  className = '',
}: HourlyCrowdChartProps) {
  const bestHours = new Set<number>();
  bestTimes.forEach((t) => parseBestTimeRange(t).forEach((h) => bestHours.add(h)));

  const chartData = data.map((d) => ({
    ...d,
    label: `${d.hour}:00`,
    isBest: bestHours.has(d.hour),
  }));

  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <XAxis
            dataKey="label"
            tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#111827',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
            }}
            labelStyle={{ color: '#F9FAFB' }}
            formatter={(value: number) => [`${value}%`, 'Crowd']}
            labelFormatter={(label) => `${label} - Score`}
          />
          {currentHour != null && (
            <ReferenceLine
              x={`${currentHour}:00`}
              stroke="#00D4FF"
              strokeWidth={2}
              strokeDasharray="4 4"
            />
          )}
          <Bar dataKey="score" radius={[4, 4, 0, 0]} maxBarSize={24}>
            {chartData.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.isBest ? '#10B981' : getCrowdColor(entry.score)}
                stroke={entry.isBest ? '#10B981' : 'transparent'}
                strokeWidth={2}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
