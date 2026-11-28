import { centavosParaTexto, formatPct, parseBRL } from '../money';

describe('parseBRL', () => {
  it.each([
    ['42,17', 4217],
    ['42.17', 4217],
    ['1.350,50', 135050],
    ['1.350', 135000],
    ['R$ 2.500,00', 250000],
    ['150', 15000],
  ])('converte "%s" em %i centavos', (texto, esperado) => {
    expect(parseBRL(texto)).toBe(esperado);
  });

  it.each(['', '   ', 'abc', '-5'])('devolve 0 para "%s"', (texto) => {
    expect(parseBRL(texto)).toBe(0);
  });
});

describe('formatacao', () => {
  it('converte centavos em texto editavel', () => {
    expect(centavosParaTexto(4217)).toBe('42,17');
    expect(centavosParaTexto(135000)).toBe('1350,00');
  });

  it('formata percentuais', () => {
    expect(formatPct(0.426)).toBe('42,6%');
    expect(formatPct(0)).toBe('0,0%');
  });
});
