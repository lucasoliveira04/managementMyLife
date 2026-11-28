import { resumoDoMes } from '../calc';
import type { Fonte, Lancamento } from '../../types';

// Dados reais da planilha de Nov.2026 (valores em reais, convertidos para centavos).
const fontes: Fonte[] = [
  { id: 's', nome: 'Salário', tipo: 'Renda Fixa', valorPadrao: 400000 },
  { id: 'v', nome: 'Vale Home office', tipo: 'Benefício', valorPadrao: 100000 },
];

const gastos = (valores: number[], fonteId: string, reservaEm?: number): Lancamento[] =>
  valores.map((v, i) => ({
    id: `${fonteId}${i}`,
    descricao: `gasto ${i}`,
    valor: Math.round(v * 100),
    fonteId,
    mes: '2026-11',
    reserva: v === reservaEm,
    recorrente: false,
  }));

const salario = [150, 300, 107, 160, 90, 70, 90, 87.11, 87, 20, 24.9, 21.93, 22.95, 11, 70, 400, 1200, 40];
const vale = [149, 109, 49, 47, 110];
const lancamentos = [...gastos(salario, 's', 1200), ...gastos(vale, 'v')];

describe('resumoDoMes', () => {
  const r = resumoDoMes(fontes, lancamentos);

  it('totaliza receitas, gastos e saldo como a planilha', () => {
    expect(r.receitas).toBe(500000);
    expect(r.gastos).toBe(341589);
    expect(r.saldo).toBe(158411);
  });

  it('calcula a renda comprometida', () => {
    expect(r.rendaComprometida).toBeCloseTo(0.683, 3);
  });

  it('soma o que foi para a reserva', () => {
    expect(r.guardadoNaReserva).toBe(120000);
  });

  it('calcula o saldo por origem', () => {
    const porNome = Object.fromEntries(r.porFonte.map((f) => [f.fonte.nome, f.sobrou]));
    expect(porNome['Salário']).toBe(104811);
    expect(porNome['Vale Home office']).toBe(53600);
  });

  it('usa a receita do mes no lugar do valor padrao da fonte', () => {
    const r2 = resumoDoMes(fontes, [], { s: 450000 });
    expect(r2.receitas).toBe(550000);
  });

  it('nao divide por zero sem receitas', () => {
    const r3 = resumoDoMes([], []);
    expect(r3.rendaComprometida).toBe(0);
    expect(r3.saldo).toBe(0);
  });

  it('mostra saldo negativo quando gasta mais que a receita', () => {
    const r4 = resumoDoMes(fontes, gastos([6000], 's'));
    expect(r4.saldo).toBe(500000 - 600000);
    expect(r4.rendaComprometida).toBeGreaterThan(1);
  });
});
