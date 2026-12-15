import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Position } from '../lib/geo';

/** A vendor with known coordinates — only these can be pinned. */
export type VendorPin = {
  vendorId: string;
  name: string;
  lat: number;
  lng: number;
};

/**
 * Leaflet map centred on the client. Vendor pins render when the nearby
 * response carries coordinates (NearbyVendorDTO latitude/longitude); vendors
 * without them simply stay in the cards beside the map.
 */
export function MapView({
  position,
  radiusMeters,
  vendors = [],
  picking,
  onPick,
  className = '',
}: {
  position: Position;
  radiusMeters: number;
  vendors?: VendorPin[];
  /** When true, tapping the map moves the position (manual fallback). */
  picking?: boolean;
  onPick?: (position: Position) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const pinsLayerRef = useRef<L.LayerGroup | null>(null);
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

    // Vendor pins live in their own layer group so result changes redraw
    // them without touching the user marker or circle.
    pinsLayerRef.current = L.layerGroup().addTo(map);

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
      pinsLayerRef.current = null;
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

  // Redraw vendor pins when the results change.
  useEffect(() => {
    const layer = pinsLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    for (const vendor of vendors) {
      L.marker([vendor.lat, vendor.lng], {
        icon: L.divIcon({
          className: '',
          html: `<div class="pg-vendor-pin" title="${vendor.name.replace(/"/g, '&quot;')}"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        }),
        keyboard: false,
        interactive: false,
      }).addTo(layer);
    }
  }, [vendors]);

  return (
    <div
      ref={containerRef}
      className={className}
      // The map owns every gesture; the page must not scroll or zoom under it.
      data-testid="nearby-map"
    />
  );
}
