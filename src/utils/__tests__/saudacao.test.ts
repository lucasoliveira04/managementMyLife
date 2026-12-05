import { saudacao } from '../saudacao';

describe('saudacao', () => {
  it.each([
    [0, 'Boa madrugada'],
    [4, 'Boa madrugada'],
    [5, 'Bom dia'],
    [11, 'Bom dia'],
    [12, 'Boa tarde'],
    [17, 'Boa tarde'],
    [18, 'Boa noite'],
    [23, 'Boa noite'],
  ])('às %ih diz "%s"', (hora, esperado) => {
    expect(saudacao(new Date(2026, 11, 5, hora, 30))).toBe(esperado);
  });
});
