import { estiloDoBanco } from '../bancos';

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('estiloDoBanco', () => {
  it('reconhece bancos pelo nome, sem ligar para acento ou caixa', () => {
    expect(estiloDoBanco('Nubank').banco).toBe('Nubank');
    expect(estiloDoBanco('Cartão Itaú Platinum').banco).toBe('Itaú');
    expect(estiloDoBanco('ITAU').banco).toBe('Itaú');
    expect(estiloDoBanco('Meu Banco do Brasil').banco).toBe('Banco do Brasil');
    expect(estiloDoBanco('Nu').banco).toBe('Nubank');
    expect(estiloDoBanco('Mercado Pago').banco).toBe('Mercado Pago');
  });

  it('cada banco tem cor diferente', () => {
    const nomes = ['Nubank', 'Itaú', 'Bradesco', 'Santander', 'Inter', 'C6', 'Banco do Brasil', 'Caixa', 'PicPay'];
    const cores = nomes.map((n) => estiloDoBanco(n).fundo);
    expect(new Set(cores).size).toBe(nomes.length);
  });

  it('exige a palavra inteira (internet nao e Inter)', () => {
    expect(estiloDoBanco('Conta internet').banco).toBe('Cartão');
  });

  it('banco desconhecido recebe sempre a mesma cor para o mesmo nome', () => {
    const a = estiloDoBanco('Banco Zeta');
    expect(a.banco).toBe('Cartão');
    expect(estiloDoBanco('banco zeta').fundo).toBe(a.fundo);
    expect(a.sigla).toBe('BZ');
  });

  it('o texto tem contraste legivel sobre o fundo em todos os estilos', () => {
    const nomes = ['Nubank', 'Itaú', 'Bradesco', 'Santander', 'Inter', 'C6', 'Banco do Brasil', 'Caixa', 'Mercado Pago', 'PicPay', 'Next', 'Neon', 'XP', 'BTG', 'Sicoob', 'Sicredi', 'Pan', 'Will', 'PagBank', 'a', 'b', 'c', 'd', 'e', 'f', 'g'];
    for (const n of nomes) {
      const e = estiloDoBanco(n);
      expect({ n, c: contraste(e.texto, e.fundo) >= 4.5 }).toEqual({ n, c: true });
    }
  });
});
