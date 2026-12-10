import type { MoneyDTO, PhoneNumberDTO } from '@proxigaz/api';

const DOUALA_TZ = 'Africa/Douala';

const numberFormat = new Intl.NumberFormat('fr-FR');

export function formatMoney(money: MoneyDTO | null | undefined): string {
  if (!money) return '—';
  if (money.currency === 'XAF' || money.currency === 'XOF') {
    return `${numberFormat.format(money.value)} FCFA`;
  }
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: money.currency }).format(
    money.value,
  );
}

export function formatPhone(phone: PhoneNumberDTO): string {
  return `+${phone.countryCode} ${phone.number}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: DOUALA_TZ,
  }).format(new Date(iso));
}

/** End of the current day in Douala, as a UTC instant, per the contract rule.
 *  Douala is UTC+1 year-round: next local midnight = 23:00 UTC. */
export function endOfDayDouala(now = new Date()): Date {
  const doualaNow = new Date(now.getTime() + 60 * 60 * 1000);
  const nextMidnightDouala = Date.UTC(
    doualaNow.getUTCFullYear(),
    doualaNow.getUTCMonth(),
    doualaNow.getUTCDate() + 1,
    0, 0, 0, 0,
  );
  return new Date(nextMidnightDouala - 60 * 60 * 1000);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

/** Parse a datetime-local value as Douala wall clock (UTC+1, no DST). */
export function parseDoualaLocalInput(value: string): Date {
  return new Date(`${value}:00+01:00`);
}

/** Format a UTC instant as a datetime-local value in Douala wall clock. */
export function toDoualaLocalInput(date: Date): string {
  return new Date(date.getTime() + 60 * 60 * 1000).toISOString().slice(0, 16);
}
