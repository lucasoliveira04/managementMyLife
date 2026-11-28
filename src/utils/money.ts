import type { Centavos } from '../types';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatBRL = (c: Centavos): string => brl.format(c / 100);

/** Converte o que a pessoa digitou ("42,17", "1.350,50", "1.350", "42.17") em centavos. */
export function parseBRL(texto: string): Centavos {
  const t = texto.trim().replace(/[R$\s]/g, '');
  if (!t) return 0;
  let normal: string;
  if (t.includes(',')) {
    normal = t.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    normal = t.replace(/\./g, ''); // "1.350" = mil trezentos e cinquenta
  } else {
    normal = t;
  }
  const n = Number(normal);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
}

/** Centavos -> texto editavel ("42,17"). */
export const centavosParaTexto = (c: Centavos): string =>
  (c / 100).toFixed(2).replace('.', ',');

export const formatPct = (v: number): string => `${(v * 100).toFixed(1).replace('.', ',')}%`;
