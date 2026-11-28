import type { Centavos, Fonte, Lancamento, ReservaManual } from '../types';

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

export interface ResumoDoMesLinha {
  mes: string; // "2026-11"
  receitas: Centavos;
  gastos: Centavos;
  saldo: Centavos;
  rendaComprometida: number;
  temLancamentos: boolean;
}

/**
 * Resumo dos ultimos `qtd` meses, terminando em `mesFinal` (do mais novo ao mais antigo).
 * A receita de cada mes e a soma do valor padrao das fontes.
 */
export function resumosPorMes(
  fontes: Fonte[],
  lancamentos: Lancamento[],
  mesFinal: string,
  qtd: number,
): ResumoDoMesLinha[] {
  const receitas = fontes.reduce((s, f) => s + f.valorPadrao, 0);
  const [anoFinal, mesNum] = mesFinal.split('-').map(Number);
  const linhas: ResumoDoMesLinha[] = [];
  for (let i = 0; i < qtd; i++) {
    const d = new Date(anoFinal, mesNum - 1 - i, 1);
    const mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const doMes = lancamentos.filter((l) => l.mes === mes);
    const gastos = doMes.reduce((s, l) => s + l.valor, 0);
    linhas.push({
      mes,
      receitas,
      gastos,
      saldo: receitas - gastos,
      rendaComprometida: receitas > 0 ? gastos / receitas : 0,
      temLancamentos: doMes.length > 0,
    });
  }
  return linhas;
}

/** Lancamentos mais recentes de todos os meses (pela data de criacao). */
export function ultimosLancamentos(lancamentos: Lancamento[], qtd: number): Lancamento[] {
  return [...lancamentos]
    .sort((a, b) => (b.data ?? b.mes).localeCompare(a.data ?? a.mes))
    .slice(0, qtd);
}

/**
 * Total ja guardado na reserva: gastos marcados como reserva (todos os meses)
 * + aportes manuais (negativos = retiradas).
 */
export function totalGuardado(lancamentos: Lancamento[], manuais: ReservaManual[] = []): Centavos {
  return (
    lancamentos.filter((l) => l.reserva).reduce((s, l) => s + l.valor, 0) +
    manuais.reduce((s, m) => s + m.valor, 0)
  );
}
