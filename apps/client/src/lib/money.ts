import type { MoneyDTO } from '@proxigaz/api';

/** FCFA has no subunit — whole amounts, grouped digits, suffix. */
export function formatMoney(money: MoneyDTO): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(money.value))} FCFA`;
}
