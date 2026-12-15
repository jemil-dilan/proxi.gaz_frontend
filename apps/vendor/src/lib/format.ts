/** Douala is UTC+1 year-round (no DST) — the contract's own arithmetic. */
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

/** "10 déc. 23:00" style, always in Douala time regardless of device tz. */
export function formatDoualaDateTime(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'fr-FR', {
    timeZone: 'Africa/Douala',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
