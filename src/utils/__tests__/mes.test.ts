import { deslocarMes, mesAtual, rotuloMes } from '../mes';

describe('mes', () => {
  it('formata o mes atual', () => {
    expect(mesAtual(new Date(2026, 10, 28))).toBe('2026-11');
  });

  it('usa o nome das abas da planilha', () => {
    expect(rotuloMes('2026-11')).toBe('Nov.2026');
    expect(rotuloMes('2027-01')).toBe('Jan.2027');
  });

  it('desloca meses atravessando o ano', () => {
    expect(deslocarMes('2026-12', 1)).toBe('2027-01');
    expect(deslocarMes('2026-01', -1)).toBe('2025-12');
    expect(deslocarMes('2026-11', 0)).toBe('2026-11');
  });
});
