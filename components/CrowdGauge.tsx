'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { cn, getCrowdColor } from '@/lib/utils';

interface CrowdGaugeProps {
  score: number;
  label?: string;
  size?: number;
  className?: string;
  animated?: boolean;
}

const RADIUS = 90;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CrowdGauge({
  score,
  label,
  size = 200,
  className,
  animated = true,
}: CrowdGaugeProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const clamped = Math.min(100, Math.max(0, score));
  const offset = CIRCUMFERENCE - (clamped / 100) * CIRCUMFERENCE;
  const color = getCrowdColor(clamped);

  return (
    <div className={cn('relative inline-flex flex-col items-center pb-12', className)}>
      <svg
        width={size}
        height={size * 0.6}
        viewBox={`0 0 ${size} ${size * 0.6}`}
        className="overflow-visible shrink-0"
      >
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EF4444" />
          </linearGradient>
        </defs>
        <path
          d={`M ${size * 0.1} ${size * 0.5} A ${RADIUS} ${RADIUS} 0 0 1 ${size - size * 0.1} ${size * 0.5}`}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={STROKE}
          strokeLinecap="round"
        />
        <motion.path
          d={`M ${size * 0.1} ${size * 0.5} A ${RADIUS} ${RADIUS} 0 0 1 ${size - size * 0.1} ${size * 0.5}`}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={animated ? { strokeDashoffset: CIRCUMFERENCE } : { strokeDashoffset: offset }}
          animate={mounted ? { strokeDashoffset: offset } : { strokeDashoffset: CIRCUMFERENCE }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
        <motion.span
          className="font-display text-3xl font-bold tabular-nums"
          style={{ color }}
          initial={animated ? { opacity: 0, scale: 0.8 } : false}
          animate={mounted ? { opacity: 1, scale: 1 } : {}}
          transition={{ delay: 0.3 }}
        >
          {Math.round(clamped)}
        </motion.span>
        <span className="text-xs text-white/50 uppercase tracking-wider">Crowd score</span>
        {label && (
          <span className="text-sm font-medium mt-1" style={{ color }}>
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
