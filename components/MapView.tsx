'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { cn } from '@/lib/utils';

export interface MapMarker {
  id: string;
  name: string;
  lat: number;
  lng: number;
  crowdScore?: number;
}

interface MapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  markers?: MapMarker[];
  selectedId?: string;
  onSelectMarker?: (marker: MapMarker) => void;
  style?: 'street' | 'satellite' | 'dark';
  className?: string;
  onMapClick?: (coords: { lat: number; lng: number }) => void;
  mode?: 'standard' | 'heat';
}

function getMarkerColor(score: number): string {
  if (score <= 35) return '#10B981';
  if (score <= 65) return '#F59E0B';
  return '#EF4444';
}

export function MapView({
  center,
  zoom = 14,
  markers = [],
  selectedId,
  onSelectMarker,
  style = 'dark',
  className,
  onMapClick,
  mode = 'standard',
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [loaded, setLoaded] = useState(false);
  const heatSourceIdRef = useRef<string | null>(null);
  const heatLayerIdRef = useRef<string | null>(null);

  const styleMap: Record<string, string> = {
    street: 'mapbox://styles/mapbox/light-v11',
    satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
    dark: 'mapbox://styles/mapbox/dark-v11',
  };

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!token || !containerRef.current) return;

    let cancelled = false;
    let map: mapboxgl.Map | null = null;
    import('mapbox-gl').then((mapboxglModule) => {
      if (cancelled || !containerRef.current) return;
      const mapboxgl = mapboxglModule.default;
      mapboxgl.accessToken = token;
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: styleMap[style] ?? styleMap.dark,
        center: [center.lng, center.lat],
        zoom,
      });
      map.addControl(new mapboxgl.NavigationControl(), 'top-right');
      map.on('load', () => setLoaded(true));
      mapRef.current = map;
    });
    return () => {
      cancelled = true;
      setLoaded(false);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      const map = mapRef.current;
      if (map && heatLayerIdRef.current && heatSourceIdRef.current) {
        if (map.getLayer(heatLayerIdRef.current)) {
          map.removeLayer(heatLayerIdRef.current);
        }
        if (map.getSource(heatSourceIdRef.current)) {
          map.removeSource(heatSourceIdRef.current);
        }
        heatLayerIdRef.current = null;
        heatSourceIdRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- center/zoom updated in separate effect
  }, [style]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setCenter([center.lng, center.lat]);
    map.setZoom(zoom);
  }, [center.lat, center.lng, zoom]);

  useEffect(() => {
    if (!loaded) return;
    import('mapbox-gl')
      .then((mapboxglModule) => {
        const mapboxgl = mapboxglModule.default;
        const map = mapRef.current;
        if (!map) return;

        try {
          // Clear existing markers
          markersRef.current.forEach((m) => m.remove());
          markersRef.current = [];

          // Clear any existing heat layer/source
          if (heatLayerIdRef.current && heatSourceIdRef.current) {
            if (map.getLayer(heatLayerIdRef.current)) {
              map.removeLayer(heatLayerIdRef.current);
            }
            if (map.getSource(heatSourceIdRef.current)) {
              map.removeSource(heatSourceIdRef.current);
            }
            heatLayerIdRef.current = null;
            heatSourceIdRef.current = null;
          }

          if (mode === 'heat') {
            // If we only have one marker, heatmap is not very helpful; just skip quietly.
            if (!markers.length) return;

            const sourceId = 'crowd-heat-source';
            const layerId = 'crowd-heat-layer';

            const features = markers.map((m) => ({
              type: 'Feature' as const,
              properties: {
                intensity:
                  typeof m.crowdScore === 'number'
                    ? Math.max(0.2, Math.min(1, m.crowdScore / 100))
                    : 0.4,
              },
              geometry: {
                type: 'Point' as const,
                coordinates: [m.lng, m.lat],
              },
            }));

            if (!map.getSource(sourceId)) {
              map.addSource(sourceId, {
                type: 'geojson',
                data: {
                  type: 'FeatureCollection',
                  features,
                },
              });
            } else {
              const src = map.getSource(sourceId) as mapboxgl.GeoJSONSource;
              src.setData({
                type: 'FeatureCollection',
                features,
              } as any);
            }

            if (!map.getLayer(layerId)) {
              map.addLayer({
                id: layerId,
                type: 'heatmap',
                source: sourceId,
                paint: {
                  'heatmap-weight': ['get', 'intensity'],
                  'heatmap-intensity': 1.2,
                  'heatmap-radius': 30,
                  'heatmap-opacity': 0.75,
                  'heatmap-color': [
                    'interpolate',
                    ['linear'],
                    ['heatmap-density'],
                    0,
                    'rgba(56, 189, 248, 0)',
                    0.3,
                    'rgba(56, 189, 248, 0.7)',
                    0.6,
                    'rgba(249, 115, 22, 0.9)',
                    1,
                    'rgba(239, 68, 68, 0.95)',
                  ],
                },
              });
            }

            heatSourceIdRef.current = sourceId;
            heatLayerIdRef.current = layerId;
            return;
          }

          // Standard pin markers
          markers.forEach((m) => {
            const el = document.createElement('div');
            el.className = 'cursor-pointer w-6 h-6 rounded-full border-2 border-white shadow-lg';
            el.style.backgroundColor =
              m.crowdScore != null ? getMarkerColor(m.crowdScore) : '#00D4FF';
            el.title = m.name;
            const marker = new mapboxgl.Marker({ element: el })
              .setLngLat([m.lng, m.lat])
              .addTo(map);
            el.addEventListener('click', () => onSelectMarker?.(m));
            markersRef.current.push(marker);
          });
        } catch {
          // Swallow mapbox runtime errors so the page doesn't crash
        }
      })
      .catch(() => {
        // ignore dynamic import errors for mapbox in heat mode
      });
  }, [loaded, markers, onSelectMarker, mode]);

  useEffect(() => {
    if (!loaded || !onMapClick) return;
    import('mapbox-gl').then((mapboxglModule) => {
      const map = mapRef.current;
      if (!map) return;
      const handler = (e: mapboxglModule.MapMouseEvent & mapboxglModule.EventData) => {
        onMapClick({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      };
      map.on('click', handler);
      return () => {
        map.off('click', handler);
      };
    });
  }, [loaded, onMapClick]);

  return (
    <div className={cn('relative w-full min-h-[300px] rounded-xl overflow-hidden bg-surface', className)}>
      <div ref={containerRef} className="absolute inset-0 w-full h-full min-h-[300px]" />
    </div>
  );
}
