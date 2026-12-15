import { useCallback, useEffect, useState } from 'react';

export interface Position {
  lat: number;
  lng: number;
  /** Where the coordinates came from, for honest UI labeling. */
  source: 'geolocation' | 'map' | 'preset';
}

/** Cameroon cities for the manual fallback (charter D-rule: search must work without geolocation). */
export const CITY_PRESETS: Array<{ name: string; lat: number; lng: number }> = [
  { name: 'Douala', lat: 4.0511, lng: 9.7679 },
  { name: 'Yaoundé', lat: 3.848, lng: 11.5021 },
  { name: 'Bafoussam', lat: 5.4781, lng: 10.4176 },
  { name: 'Bamenda', lat: 5.9597, lng: 10.1459 },
  { name: 'Garoua', lat: 9.3265, lng: 13.398 },
  { name: 'Maroua', lat: 10.591, lng: 14.3159 },
];

const LAST_POSITION_KEY = 'proxigaz.client.position';

export function loadLastPosition(): Position | null {
  try {
    const raw = localStorage.getItem(LAST_POSITION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Position;
    if (
      typeof parsed?.lat === 'number' &&
      typeof parsed?.lng === 'number' &&
      parsed.lat >= 1.6 &&
      parsed.lat <= 13.1 &&
      parsed.lng >= 8.4 &&
      parsed.lng <= 16.2
    ) {
      return parsed;
    }
  } catch {
    // Corrupted storage — fall through to null.
  }
  return null;
}

function saveLastPosition(position: Position): void {
  try {
    localStorage.setItem(LAST_POSITION_KEY, JSON.stringify(position));
  } catch {
    // Storage may be unavailable (private mode); the session still works.
  }
}

export type LocationState =
  | { phase: 'idle' }
  | { phase: 'locating' }
  | { phase: 'ready'; position: Position }
  | { phase: 'denied' }
  | { phase: 'error' };

/**
 * Geolocation with a persisted last position. A permission denial is its own
 * state (not an error) so the UI can offer the manual fallback calmly.
 */
export function useLocation(): {
  state: LocationState;
  lastPosition: Position | null;
  locate: () => void;
  setPosition: (position: Position) => void;
} {
  const [state, setState] = useState<LocationState>({ phase: 'idle' });
  const [lastPosition, setLastPosition] = useState<Position | null>(() => loadLastPosition());

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState({ phase: 'error' });
      return;
    }
    setState({ phase: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (result) => {
        const position: Position = {
          lat: result.coords.latitude,
          lng: result.coords.longitude,
          source: 'geolocation',
        };
        saveLastPosition(position);
        setLastPosition(position);
        setState({ phase: 'ready', position });
      },
      (error) => {
        setState(error.code === error.PERMISSION_DENIED ? { phase: 'denied' } : { phase: 'error' });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 30_000 },
    );
  }, []);

  const setPosition = useCallback((position: Position) => {
    saveLastPosition(position);
    setLastPosition(position);
    setState({ phase: 'ready', position });
  }, []);

  // A returning user with a stored position starts straight in the results.
  useEffect(() => {
    if (lastPosition && state.phase === 'idle') {
      setState({ phase: 'ready', position: lastPosition });
    }
  }, []);

  return { state, lastPosition, locate, setPosition };
}

/** Metres → "850 m" / "2,4 km" in the active locale's digits. */
export function formatDistance(meters: number, locale: string): string {
  if (meters < 1000) return `${new Intl.NumberFormat(locale).format(meters)} m`;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(meters / 1000)} km`;
}
