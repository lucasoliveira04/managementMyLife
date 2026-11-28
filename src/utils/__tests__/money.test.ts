import { centavosParaTexto, formatPct, parseBRL } from '../money';

describe('parseBRL', () => {
  it.each([
    ['87,11', 8711],
    ['87.11', 8711],
    ['1.200,50', 120050],
    ['1.200', 120000],
    ['R$ 4.000,00', 400000],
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
    expect(centavosParaTexto(8711)).toBe('87,11');
    expect(centavosParaTexto(120000)).toBe('1200,00');
  });

  it('formata percentuais', () => {
    expect(formatPct(0.683)).toBe('68,3%');
    expect(formatPct(0)).toBe('0,0%');
  });
});
