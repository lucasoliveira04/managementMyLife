import type { Centavos, Essencial, Fonte, Lancamento, ReservaManual } from '../types';

export interface SaldoFonte {
  fonte: Fonte;
  receita: Centavos;
  gasto: Centavos;
  sobrou: Centavos;
}

export interface ResumoMes {
  receitas: Centavos;
  gastos: Centavos;
  saldo: Centavos;
  rendaComprometida: number; // 0..1+
  guardadoNoMes: Centavos;
  porFonte: SaldoFonte[];
}

/** receitasMes: fonteId -> valor da receita naquele mes (cai no valorPadrao da fonte se ausente) */
export function resumoDoMes(
  fontes: Fonte[],
  lancamentos: Lancamento[],
  receitasMes: Record<string, Centavos> = {},
): ResumoMes {
  const porFonte = fontes.map((fonte) => {
    const receita = receitasMes[fonte.id] ?? fonte.valorPadrao;
    const gasto = lancamentos
      .filter((l) => l.fonteId === fonte.id)
      .reduce((s, l) => s + l.valor, 0);
    return { fonte, receita, gasto, sobrou: receita - gasto };
  });
  const receitas = porFonte.reduce((s, f) => s + f.receita, 0);
  const gastos = lancamentos.reduce((s, l) => s + l.valor, 0);
  return {
    receitas,
    gastos,
    saldo: receitas - gastos,
    rendaComprometida: receitas > 0 ? gastos / receitas : 0,
    guardadoNoMes: lancamentos.filter((l) => l.reserva).reduce((s, l) => s + l.valor, 0),
    porFonte,
  };
}

export interface ResumoReserva {
  totalGuardado: Centavos;
  essencialMensal: Centavos;
  metaMeses: number;
  coberturaMeses: number | null;
  coberturaDias: number | null;
  metaValor: Centavos;
  falta: Centavos;
  progresso: number; // 0..1
}

export function resumoReserva(
  lancamentosReserva: Lancamento[],
  manuais: ReservaManual[],
  essenciais: Essencial[],
  metaMeses: number,
): ResumoReserva {
  const totalGuardado =
    lancamentosReserva.filter((l) => l.reserva).reduce((s, l) => s + l.valor, 0) +
    manuais.reduce((s, m) => s + m.valor, 0);
  const essencialMensal = essenciais.reduce((s, e) => s + e.valorMensal, 0);
  const metaValor = essencialMensal * metaMeses;
  return {
    totalGuardado,
    essencialMensal,
    metaMeses,
    coberturaMeses: essencialMensal > 0 ? totalGuardado / essencialMensal : null,
    coberturaDias: essencialMensal > 0 ? (totalGuardado / essencialMensal) * 30 : null,
    metaValor,
    falta: Math.max(metaValor - totalGuardado, 0),
    progresso: metaValor > 0 ? Math.min(totalGuardado / metaValor, 1) : 0,
  };
}
