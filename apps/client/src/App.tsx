import { useState } from 'react';
import { NearbyScreen } from './routes/nearby';
import { TrackingScreen } from './routes/tracking';

/**
 * Client PWA shell: nearby search (Sprint 2), order submission from the
 * quote sheet, and order tracking from the one-time token stored at
 * creation. No account: the tracking token is the credential.
 */
export function App() {
  const [screen, setScreen] = useState<'nearby' | 'tracking'>('nearby');

  return screen === 'tracking' ? (
    <TrackingScreen onBack={() => setScreen('nearby')} />
  ) : (
    <NearbyScreen onOpenTracking={() => setScreen('tracking')} />
  );
}
