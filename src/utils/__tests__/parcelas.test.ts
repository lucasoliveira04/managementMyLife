import type { Cartao, CompraParcelada } from '../../types';
import {
  adiarParcela,
  criarCronograma,
  dividirParcelas,
  parcelasAte,
  parcelasDaCompra,
  parcelasDoMes,
  primeiroMesDaCompra,
  resumoDaCompra,
  usoDoCartao,
} from '../parcelas';

const compra = (over: Partial<CompraParcelada> = {}): CompraParcelada => ({
  id: 'c1',
  descricao: 'Notebook',
  valorTotal: 100000,
  parcelas: 4,
  mesesParcelas: ['2026-11', '2026-12', '2027-01', '2027-02'],
  fonteId: 'f1',
  cartaoId: 'k1',
  criadoEm: '2026-11-03T10:00:00.000Z',
  ...over,
});

describe('dividirParcelas', () => {
  it('divide igualmente', () => expect(dividirParcelas(100000, 4)).toEqual([25000, 25000, 25000, 25000]));
  it('joga a sobra na ultima parcela e preserva o total', () => {
    const p = dividirParcelas(10000, 3);
    expect(p).toEqual([3333, 3333, 3334]);
    expect(p.reduce((a, b) => a + b, 0)).toBe(10000);
  });
  it('sem parcelas devolve vazio', () => expect(dividirParcelas(100, 0)).toEqual([]));
});

describe('criarCronograma', () => {
  it('vira o ano', () => expect(criarCronograma('2026-11', 3)).toEqual(['2026-11', '2026-12', '2027-01']));
});

describe('primeiroMesDaCompra', () => {
  it('antes do fechamento fica no mes atual', () =>
    expect(primeiroMesDaCompra(new Date(2026, 10, 5), 10)).toBe('2026-11'));
  it('depois do fechamento vai para o mes seguinte', () =>
    expect(primeiroMesDaCompra(new Date(2026, 10, 20), 10)).toBe('2026-12'));
  it('sem fechamento usa o mes atual', () =>
    expect(primeiroMesDaCompra(new Date(2026, 10, 28))).toBe('2026-11'));
});

describe('parcelas como lancamentos', () => {
  it('gera uma por parcela com numero e total', () => {
    const l = parcelasDaCompra(compra());
    expect(l).toHaveLength(4);
    expect(l[1]).toMatchObject({ mes: '2026-12', valor: 25000, parcela: 2, parcelas: 4, compraId: 'c1', reserva: false });
  });
  it('filtra por mes e soma varias compras', () => {
    const outra = compra({ id: 'c2', valorTotal: 6000, parcelas: 2, mesesParcelas: ['2026-12', '2027-01'] });
    expect(parcelasDoMes([compra(), outra], '2026-12').map((l) => l.valor)).toEqual([25000, 3000]);
    expect(parcelasDoMes([compra()], '2026-10')).toEqual([]);
  });
  it('parcelasAte nao inclui o futuro', () =>
    expect(parcelasAte([compra()], '2026-12').map((l) => l.parcela)).toEqual([1, 2]));
});

describe('adiarParcela', () => {
  const base = ['2026-11', '2026-12', '2027-01', '2027-02'];
  it('adia esta e as seguintes', () =>
    expect(adiarParcela(base, 2, 1, true)).toEqual(['2026-11', '2027-01', '2027-02', '2027-03']));
  it('adia so esta', () =>
    expect(adiarParcela(base, 2, 2, false)).toEqual(['2026-11', '2027-02', '2027-01', '2027-02']));
  it('nao muda com valores invalidos', () => {
    expect(adiarParcela(base, 9, 1, true)).toEqual(base);
    expect(adiarParcela(base, 1, 0, true)).toEqual(base);
  });
  it('nao altera o array original', () => {
    adiarParcela(base, 1, 1, true);
    expect(base[0]).toBe('2026-11');
  });
});

describe('resumoDaCompra', () => {
  it('conta pagas, restantes e proxima', () => {
    const r = resumoDaCompra(compra(), '2026-12');
    expect(r).toMatchObject({ pagas: 1, restantes: 3, valorRestante: 75000, ultimoMes: '2027-02' });
    expect(r.proxima).toEqual({ parcela: 2, mes: '2026-12', valor: 25000 });
  });
  it('compra quitada nao tem proxima', () => {
    const r = resumoDaCompra(compra(), '2027-06');
    expect(r.restantes).toBe(0);
    expect(r.proxima).toBeUndefined();
  });
});

describe('usoDoCartao', () => {
  const cartao: Cartao = { id: 'k1', nome: 'Cartao', limite: 200000 };
  it('calcula comprometido, disponivel e fatura do mes', () => {
    const outra = compra({ id: 'c2', cartaoId: 'k2' });
    const u = usoDoCartao(cartao, [compra(), outra], '2026-12');
    expect(u).toMatchObject({ comprometido: 75000, disponivel: 125000, faturaDoMes: 25000, compras: 1 });
    expect(u.usoDoLimite).toBeCloseTo(0.375);
  });
  it('sem limite nao calcula disponivel', () => {
    expect(usoDoCartao({ ...cartao, limite: 0 }, [compra()], '2026-12').disponivel).toBeNull();
  });
});
