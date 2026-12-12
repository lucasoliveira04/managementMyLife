import type { Cartao, Centavos, CompraParcelada, Lancamento } from '../types';
import { deslocarMes, mesAtual } from './mes';

/** Divide o total em `n` parcelas em centavos; a diferenca de arredondamento vai na ultima. */
export function dividirParcelas(total: Centavos, n: number): Centavos[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n);
  const lista = Array<Centavos>(n).fill(base);
  lista[n - 1] = total - base * (n - 1);
  return lista;
}

/** Meses consecutivos a partir do primeiro ("2026-11", 3 -> 2026-11, 2026-12, 2027-01). */
export function criarCronograma(primeiroMes: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => deslocarMes(primeiroMes, i));
}

/**
 * Mes da primeira parcela: se hoje ja passou do dia de fechamento do cartao,
 * a compra cai na fatura do mes seguinte.
 */
export function primeiroMesDaCompra(hoje: Date, diaFechamento?: number): string {
  const atual = mesAtual(hoje);
  return diaFechamento && hoje.getDate() > diaFechamento ? deslocarMes(atual, 1) : atual;
}

/** Valor de cada parcela da compra (na ordem). */
export const valoresDaCompra = (c: CompraParcelada): Centavos[] => dividirParcelas(c.valorTotal, c.parcelas);

/** Parcelas da compra como lancamentos (virtuais), um por parcela. */
export function parcelasDaCompra(c: CompraParcelada): Lancamento[] {
  const valores = valoresDaCompra(c);
  return c.mesesParcelas.map((mes, i) => ({
    id: `parcela-${c.id}-${i + 1}`,
    descricao: c.descricao,
    valor: valores[i] ?? 0,
    fonteId: c.fonteId,
    mes,
    data: c.criadoEm,
    reserva: false,
    recorrente: false,
    compraId: c.id,
    parcela: i + 1,
    parcelas: c.parcelas,
    cartaoId: c.cartaoId,
  }));
}

/** Parcelas que caem em `mes`, de todas as compras. */
export function parcelasDoMes(compras: CompraParcelada[], mes: string): Lancamento[] {
  return compras.flatMap(parcelasDaCompra).filter((l) => l.mes === mes);
}

/** Parcelas ate `mes` (inclusive): o que ja foi cobrado, para totais e historico. */
export function parcelasAte(compras: CompraParcelada[], mes: string): Lancamento[] {
  return compras.flatMap(parcelasDaCompra).filter((l) => l.mes <= mes);
}

/**
 * Adia a parcela de numero `parcela` (1..n) em `meses` meses.
 * Com `seguintes`, as parcelas seguintes andam junto (a data final da compra tambem muda);
 * sem, so aquela parcela muda de mes.
 */
export function adiarParcela(
  mesesParcelas: string[],
  parcela: number,
  meses: number,
  seguintes: boolean,
): string[] {
  if (meses <= 0 || parcela < 1 || parcela > mesesParcelas.length) return [...mesesParcelas];
  return mesesParcelas.map((m, i) => {
    const n = i + 1;
    return n === parcela || (seguintes && n > parcela) ? deslocarMes(m, meses) : m;
  });
}

export interface ResumoCompra {
  pagas: number; // parcelas em meses anteriores ao atual
  restantes: number; // do mes atual em diante
  valorRestante: Centavos;
  proxima?: { parcela: number; mes: string; valor: Centavos };
  ultimoMes: string;
}

export function resumoDaCompra(c: CompraParcelada, hoje: string): ResumoCompra {
  const valores = valoresDaCompra(c);
  let pagas = 0;
  let valorRestante = 0;
  let proxima: ResumoCompra['proxima'];
  c.mesesParcelas.forEach((mes, i) => {
    if (mes < hoje) pagas++;
    else {
      valorRestante += valores[i] ?? 0;
      if (!proxima || mes < proxima.mes) proxima = { parcela: i + 1, mes, valor: valores[i] ?? 0 };
    }
  });
  return {
    pagas,
    restantes: c.parcelas - pagas,
    valorRestante,
    proxima,
    ultimoMes: [...c.mesesParcelas].sort().slice(-1)[0] ?? hoje,
  };
}

export interface UsoCartao {
  comprometido: Centavos; // parcelas do mes atual em diante
  disponivel: Centavos | null; // null quando o cartao nao tem limite informado
  usoDoLimite: number; // 0..1
  faturaDoMes: Centavos;
  compras: number; // compras com parcelas em aberto
}

export function usoDoCartao(cartao: Cartao, compras: CompraParcelada[], hoje: string): UsoCartao {
  const doCartao = compras.filter((c) => c.cartaoId === cartao.id);
  let comprometido = 0;
  let faturaDoMes = 0;
  let emAberto = 0;
  for (const c of doCartao) {
    const r = resumoDaCompra(c, hoje);
    comprometido += r.valorRestante;
    if (r.restantes > 0) emAberto++;
    faturaDoMes += parcelasDaCompra(c)
      .filter((l) => l.mes === hoje)
      .reduce((s, l) => s + l.valor, 0);
  }
  return {
    comprometido,
    disponivel: cartao.limite > 0 ? cartao.limite - comprometido : null,
    usoDoLimite: cartao.limite > 0 ? Math.min(comprometido / cartao.limite, 1) : 0,
    faturaDoMes,
    compras: emAberto,
  };
}
