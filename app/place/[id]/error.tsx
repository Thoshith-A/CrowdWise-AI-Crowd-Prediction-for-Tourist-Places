'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function PlaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[60vh] bg-background flex flex-col items-center justify-center p-6 text-center">
      <AlertCircle className="h-10 w-10 text-danger mb-3" />
      <h2 className="font-display text-lg font-semibold text-foreground mb-2">Couldn&apos;t load this place</h2>
      <p className="text-white/70 text-sm max-w-md mb-4">{error.message || 'Check your connection and try again.'}</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={reset}>Retry</Button>
        <Button size="sm" variant="secondary" asChild>
          <Link href="/">Search another place</Link>
        </Button>
      </div>
    </div>
  );
}
