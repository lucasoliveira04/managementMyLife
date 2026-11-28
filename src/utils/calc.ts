import type { Centavos, Fonte, Lancamento } from '../types';

export interface SaldoFonte {
  fonte: Fonte;
  receita: Centavos;
  gasto: Centavos;
  sobrou: Centavos;
}

export interface ResumoMes {
  receitas: Centavos; // Total de Receitas
  gastos: Centavos; // Total de Gastos
  saldo: Centavos; // Saldo Total Restante
  rendaComprometida: number; // gastos / receitas (0..1+)
  guardadoNaReserva: Centavos; // gastos marcados RESERVA? = Sim
  porFonte: SaldoFonte[]; // Saldo por origem de lancamento
}

/**
 * Replica as formulas da aba mensal da planilha.
 * receitasMes: receita especifica do mes por fonte (cai no valorPadrao da fonte se ausente).
 */
export function resumoDoMes(
  fontes: Fonte[],
  lancamentos: Lancamento[],
  receitasMes: Record<string, Centavos> = {},
): ResumoMes {
  const porFonte = fontes.map((fonte) => {
    const receita = receitasMes[fonte.id] ?? fonte.valorPadrao;
    const gasto = lancamentos.filter((l) => l.fonteId === fonte.id).reduce((s, l) => s + l.valor, 0);
    return { fonte, receita, gasto, sobrou: receita - gasto };
  });
  const receitas = porFonte.reduce((s, f) => s + f.receita, 0);
  const gastos = lancamentos.reduce((s, l) => s + l.valor, 0);
  return {
    receitas,
    gastos,
    saldo: receitas - gastos,
    rendaComprometida: receitas > 0 ? gastos / receitas : 0,
    guardadoNaReserva: lancamentos.filter((l) => l.reserva).reduce((s, l) => s + l.valor, 0),
    porFonte,
  };
}
