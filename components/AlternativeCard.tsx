'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { CrowdBadge } from '@/components/CrowdBadge';
import { cn } from '@/lib/utils';

export interface AlternativeCardData {
  name: string;
  category: string;
  lat: number;
  lng: number;
  distance_km: number;
  crowd_score: number;
  reasoning: string;
  photoUrl?: string;
}

interface AlternativeCardProps {
  data: AlternativeCardData;
  index?: number;
  onSelect?: () => void;
  className?: string;
}

export function AlternativeCard({ data, index = 0, onSelect, className }: AlternativeCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card
        className={cn(
          'overflow-hidden transition-all hover:border-accent/30 cursor-pointer',
          className
        )}
        onClick={onSelect}
      >
        <div className="aspect-video bg-white/5 relative overflow-hidden">
          {data.photoUrl ? (
            <Image
              src={data.photoUrl}
              alt={data.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <MapPin className="h-12 w-12 text-white/20" />
            </div>
          )}
          <div className="absolute top-2 right-2">
            <CrowdBadge score={data.crowd_score} size="sm" />
          </div>
        </div>
        <CardHeader className="pb-2">
          <h3 className="font-display font-semibold text-foreground truncate">{data.name}</h3>
          <p className="text-xs text-white/50 capitalize">{data.category}</p>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          <p className="text-sm text-white/70 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-accent" />
            {data.distance_km.toFixed(1)} km away
          </p>
          {data.reasoning && (
            <p className="text-xs text-white/50 line-clamp-2">{data.reasoning}</p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
