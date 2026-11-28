import {
  aportesPorMes,
  resumoDoMes,
  resumoReserva,
  resumosPorMes,
  totalGuardado,
  ultimosLancamentos,
} from '../calc';
import type { Essencial, Fonte, Lancamento, ReservaManual } from '../../types';

// Dados FICTICIOS (o repositorio e publico). Valores em centavos.
const fontes: Fonte[] = [
  { id: 'a', nome: 'Renda A', tipo: 'Fixa', valorPadrao: 300000 }, // R$ 3.000
  { id: 'b', nome: 'Renda B', tipo: 'Beneficio', valorPadrao: 80000 }, // R$ 800
];

const lanc = (id: string, valor: number, fonteId: string, mes = '2026-11', extra: Partial<Lancamento> = {}): Lancamento => ({
  id,
  descricao: `gasto ${id}`,
  valor,
  fonteId,
  mes,
  reserva: false,
  recorrente: false,
  ...extra,
});

// Renda A: 100 + 200,50 + 49,50 + 500 (reserva) = R$ 850 | Renda B: 80,25 + 19,75 = R$ 100
const lancamentos: Lancamento[] = [
  lanc('1', 10000, 'a'),
  lanc('2', 20050, 'a'),
  lanc('3', 4950, 'a'),
  lanc('4', 50000, 'a', '2026-11', { reserva: true }),
  lanc('5', 8025, 'b'),
  lanc('6', 1975, 'b'),
];

describe('resumoDoMes', () => {
  const r = resumoDoMes(fontes, lancamentos);

  it('totaliza receitas, gastos e saldo', () => {
    expect(r.receitas).toBe(380000);
    expect(r.gastos).toBe(95000);
    expect(r.saldo).toBe(285000);
  });

  it('calcula a renda comprometida', () => {
    expect(r.rendaComprometida).toBeCloseTo(0.25, 5);
  });

  it('soma o que foi para a reserva', () => {
    expect(r.guardadoNaReserva).toBe(50000);
  });

  it('calcula o saldo por origem', () => {
    const porNome = Object.fromEntries(r.porFonte.map((f) => [f.fonte.nome, f.sobrou]));
    expect(porNome['Renda A']).toBe(215000);
    expect(porNome['Renda B']).toBe(70000);
  });

  it('usa a receita do mes no lugar do valor padrao da fonte', () => {
    const r2 = resumoDoMes(fontes, [], { a: 350000 });
    expect(r2.receitas).toBe(430000);
  });

  it('nao divide por zero sem receitas', () => {
    const r3 = resumoDoMes([], []);
    expect(r3.rendaComprometida).toBe(0);
    expect(r3.saldo).toBe(0);
  });

  it('mostra saldo negativo quando gasta mais que a receita', () => {
    const r4 = resumoDoMes(fontes, [lanc('x', 400000, 'a')]);
    expect(r4.saldo).toBe(380000 - 400000);
    expect(r4.rendaComprometida).toBeGreaterThan(1);
  });
});

describe('resumosPorMes', () => {
  const lancs = [lanc('n', 100000, 'a', '2026-11'), lanc('o1', 200000, 'a', '2026-10'), lanc('o2', 50000, 'a', '2026-10')];

  it('lista os meses do mais novo ao mais antigo, atravessando o ano', () => {
    const r = resumosPorMes(fontes, lancs, '2026-01', 3);
    expect(r.map((l) => l.mes)).toEqual(['2026-01', '2025-12', '2025-11']);
  });

  it('soma os gastos de cada mes e usa a receita das fontes', () => {
    const r = resumosPorMes(fontes, lancs, '2026-11', 2);
    expect(r[0]).toMatchObject({ mes: '2026-11', gastos: 100000, receitas: 380000, saldo: 280000 });
    expect(r[1]).toMatchObject({ mes: '2026-10', gastos: 250000, temLancamentos: true });
    expect(r[1].rendaComprometida).toBeCloseTo(250000 / 380000);
  });

  it('marca meses sem lancamentos', () => {
    expect(resumosPorMes(fontes, lancs, '2026-12', 1)[0].temLancamentos).toBe(false);
  });
});

describe('ultimosLancamentos e totalGuardado', () => {
  const lancs: Lancamento[] = [
    lanc('a', 1, 'a', '2026-10', { data: '2026-10-05T10:00:00.000Z' }),
    lanc('b', 2, 'a', '2026-11', { data: '2026-11-20T10:00:00.000Z', reserva: true }),
    lanc('c', 3, 'a', '2026-11', { data: '2026-11-25T10:00:00.000Z', reserva: true }),
  ];

  it('ordena pela data, do mais recente, e limita a quantidade', () => {
    expect(ultimosLancamentos(lancs, 2).map((l) => l.id)).toEqual(['c', 'b']);
  });

  it('soma so o que foi para a reserva', () => {
    expect(totalGuardado(lancs)).toBe(5);
  });

  it('inclui aportes e retiradas manuais', () => {
    const manuais: ReservaManual[] = [
      { id: 'm1', mes: '2026-11', valor: 100000 },
      { id: 'm2', mes: '2026-12', valor: -100 },
    ];
    expect(totalGuardado(lancs, manuais)).toBe(5 + 100000 - 100);
  });
});

describe('reserva', () => {
  const manuais: ReservaManual[] = [{ id: 'm', mes: '2026-11', valor: 100000 }]; // R$ 1.000
  const essenciais: Essencial[] = [
    { id: 'e1', nome: 'Item 1', valorMensal: 20000 },
    { id: 'e2', nome: 'Item 2', valorMensal: 30000 },
  ]; // R$ 500 por mes
  const guardar = [lanc('g', 50000, 'a', '2026-11', { reserva: true })]; // R$ 500 automatico

  it('calcula cobertura, meta e progresso', () => {
    const r = resumoReserva(guardar, manuais, essenciais, 6);
    expect(r.totalGuardado).toBe(150000);
    expect(r.essencialMensal).toBe(50000);
    expect(r.metaValor).toBe(300000);
    expect(r.coberturaMeses).toBeCloseTo(3, 5);
    expect(Math.round(r.coberturaDias ?? 0)).toBe(90);
    expect(r.falta).toBe(150000);
    expect(r.progresso).toBeCloseTo(0.5, 5);
  });

  it('limita o progresso a 100% quando a meta e superada', () => {
    const r = resumoReserva([], [{ id: 'm', mes: '2026-11', valor: 400000 }], essenciais, 6);
    expect(r.falta).toBe(0);
    expect(r.progresso).toBe(1);
  });

  it('nao calcula cobertura sem gastos essenciais', () => {
    const r = resumoReserva(guardar, manuais, [], 6);
    expect(r.coberturaMeses).toBeNull();
    expect(r.progresso).toBe(0);
  });

  it('monta os aportes por mes com acumulado, do mais antigo ao mais novo', () => {
    const outubro = lanc('o', 50000, 'a', '2026-10', { reserva: true });
    const r = aportesPorMes(
      [...guardar, outubro],
      [...manuais, { id: 'r', mes: '2026-12', valor: -20000 }],
    );
    expect(r.map((a) => a.mes)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(r[1]).toMatchObject({ automatico: 50000, manual: 100000, total: 150000 });
    expect(r[2]).toMatchObject({ total: -20000, acumulado: 50000 + 150000 - 20000 });
  });
});
