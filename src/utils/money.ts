import type { Centavos } from '../types';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatBRL = (c: Centavos) => brl.format(c / 100);

/** "42,17" | "1.350" | "42.17" -> 4217 */
export function parseBRL(texto: string): Centavos {
  const t = texto.trim().replace(/[R$\s]/g, '');
  if (!t) return 0;
  const normal = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  const n = Number(normal);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export const formatPct = (v: number) => `${(v * 100).toFixed(1).replace('.', ',')}%`;
