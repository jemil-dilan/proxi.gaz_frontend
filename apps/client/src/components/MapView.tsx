import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Position } from '../lib/geo';

/**
 * Leaflet map centred on the client. The nearby endpoint does not expose
 * vendor coordinates, so the map shows the honest picture: the user's
 * position, the radius actually applied, and — in manual mode — taps to
 * move that position. Vendor distances live in the cards beside it.
 */
export function MapView({
  position,
  radiusMeters,
  picking,
  onPick,
  className = '',
}: {
  position: Position;
  radiusMeters: number;
  /** When true, tapping the map moves the position (manual fallback). */
  picking?: boolean;
  onPick?: (position: Position) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const pickRef = useRef(picking);
  pickRef.current = picking;
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [position.lat, position.lng],
      zoom: 14,
      zoomControl: false,
      attributionControl: true,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const marker = L.marker([position.lat, position.lng], {
      icon: L.divIcon({
        className: '',
        html: '<div class="pg-user-marker"><div class="pg-user-marker-pulse"></div></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
      keyboard: false,
      interactive: false,
    }).addTo(map);

    const circle = L.circle([position.lat, position.lng], {
      radius: radiusMeters,
      color: 'var(--pg-green)',
      weight: 1.5,
      opacity: 0.6,
      fillColor: 'var(--pg-green)',
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (!pickRef.current || !onPickRef.current) return;
      onPickRef.current({ lat: event.latlng.lat, lng: event.latlng.lng, source: 'map' });
    });

    mapRef.current = map;
    markerRef.current = marker;
    circleRef.current = circle;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Position or radius changes move the marker and circle without recreating
  // the map (and without a tile refetch).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markerRef.current?.setLatLng([position.lat, position.lng]);
    circleRef.current?.setLatLng([position.lat, position.lng]);
    circleRef.current?.setRadius(radiusMeters);
    map.setView([position.lat, position.lng], map.getZoom(), { animate: true });
  }, [position.lat, position.lng, radiusMeters]);

  return (
    <div
      ref={containerRef}
      className={className}
      // The map owns every gesture; the page must not scroll or zoom under it.
      data-testid="nearby-map"
    />
  );
}
