'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type WISAAvatarProps = {
  state: 'idle' | 'listening' | 'speaking';
  className?: string;
};

export function WISAAvatar({ state, className }: WISAAvatarProps) {
  const pulseColor =
    state === 'listening' ? 'shadow-emerald-400/70 bg-emerald-400' : 'shadow-cyan-400/60 bg-cyan-400';

  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      <motion.div
        className={cn(
          'relative flex h-10 w-10 items-center justify-center rounded-full shadow-[0_0_40px] shadow-cyan-500/40',
          'bg-gradient-to-tr from-cyan-400 via-sky-500 to-blue-600'
        )}
        animate={
          state === 'speaking'
            ? {
                scale: [1, 1.1, 1],
                boxShadow: [
                  '0 0 30px rgba(56,189,248,0.5)',
                  '0 0 55px rgba(56,189,248,0.9)',
                  '0 0 30px rgba(56,189,248,0.5)',
                ],
              }
            : state === 'listening'
            ? {
                scale: [1, 1.08, 1],
              }
            : {
                scale: [1, 1.03, 1],
              }
        }
        transition={{
          duration: state === 'idle' ? 3 : 1.4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <div className="relative h-6 w-6 rounded-full bg-slate-950/60 backdrop-blur-sm">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/70 to-cyan-200/50 opacity-80" />
          <div className="absolute left-1 top-1 h-2 w-2 rounded-full bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.8)]" />
        </div>
      </motion.div>

      <motion.div
        className={cn(
          'pointer-events-none absolute h-12 w-12 rounded-full blur-xl opacity-60',
          pulseColor
        )}
        animate={{
          scale: state === 'speaking' ? [1, 1.4, 1] : state === 'listening' ? [1, 1.3, 1] : [0.95, 1.15, 0.95],
          opacity: state === 'idle' ? [0.3, 0.55, 0.3] : [0.4, 0.85, 0.4],
        }}
        transition={{
          duration: state === 'speaking' ? 1.2 : 1.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </div>
  );
}

