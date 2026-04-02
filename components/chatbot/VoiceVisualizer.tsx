'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type VoiceVisualizerProps = {
  active: boolean;
  className?: string;
};

export function VoiceVisualizer({ active, className }: VoiceVisualizerProps) {
  const bars = [0, 1, 2, 3, 4];

  return (
    <div className={cn('flex items-end gap-[3px]', className)}>
      {bars.map((i) => (
        <motion.span
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          className="w-[3px] rounded-full bg-emerald-400/80"
          animate={
            active
              ? {
                  height: ['6px', '18px', '8px'],
                  opacity: [0.5, 1, 0.7],
                }
              : {
                height: '4px',
                opacity: 0.4,
              }
          }
          transition={{
            duration: 0.6 + i * 0.08,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

