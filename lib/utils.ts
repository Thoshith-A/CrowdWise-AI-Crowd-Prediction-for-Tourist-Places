import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getCrowdColor(score: number): string {
  if (score <= 25) return '#10B981'; // success / low
  if (score <= 50) return '#10B981'; // low-moderate
  if (score <= 65) return '#F59E0B'; // warning / medium
  if (score <= 85) return '#F59E0B'; // high
  return '#EF4444'; // danger / extreme
}

export function getCrowdLabel(score: number): string {
  if (score <= 25) return 'Low';
  if (score <= 50) return 'Moderate';
  if (score <= 65) return 'High';
  if (score <= 85) return 'Very High';
  return 'Extreme';
}
