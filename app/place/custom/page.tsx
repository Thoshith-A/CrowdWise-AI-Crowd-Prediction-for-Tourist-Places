'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SearchBar } from '@/components/SearchBar';

function CustomPlaceContent() {
  const searchParams = useSearchParams();
  const name = searchParams.get('name') ?? 'Unknown place';
  const q = searchParams.get('q') ?? '';

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <h1 className="font-display text-xl font-semibold truncate">{name}</h1>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <p className="text-white/60 mb-4">We couldn&apos;t find coordinates for &quot;{q || name}&quot;. Search again for a specific venue.</p>
        <SearchBar />
      </main>
    </div>
  );
}

export default function CustomPlacePage() {
  return (
    <Suspense fallback={null}>
      <CustomPlaceContent />
    </Suspense>
  );
}
