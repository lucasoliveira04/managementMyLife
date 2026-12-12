import { erroDoConvite, gerarSenha, textoDoConvite, validarConvite } from '../convites';

describe('gerarSenha', () => {
  it('gera senhas do tamanho pedido, sem caracteres confusos, e diferentes entre si', () => {
    const a = gerarSenha();
    expect(a).toHaveLength(12);
    expect(a).toMatch(/^[a-zA-Z2-9]+$/);
    expect(a).not.toMatch(/[0OlI1]/);
    expect(gerarSenha()).not.toBe(a);
    expect(gerarSenha(20)).toHaveLength(20);
  });
});

describe('validarConvite', () => {
  it('exige nome e e-mail válido; senha, se vier, com 6+ caracteres', () => {
    expect(validarConvite('', 'a@b.com', '')).not.toBeNull();
    expect(validarConvite('Ana', 'ana', '')).not.toBeNull();
    expect(validarConvite('Ana', 'a@b.com', '123')).not.toBeNull();
    expect(validarConvite('Ana', 'a@b.com', '')).toBeNull();
    expect(validarConvite('Ana', 'a@b.com', 'abcdef')).toBeNull();
  });
});

describe('textoDoConvite / erroDoConvite', () => {
  it('monta a mensagem com e-mail e senha', () => {
    const t = textoDoConvite('Ana Souza', 'ana@exemplo.com', 'Abc123xyz');
    expect(t).toContain('Oi, Ana!');
    expect(t).toContain('E-mail: ana@exemplo.com');
    expect(t).toContain('Senha temporária: Abc123xyz');
  });
  it('inclui o link do app quando informado', () => {
    const t = textoDoConvite('Ana', 'ana@exemplo.com', 'Abc123xyz', 'https://exemplo.com/app');
    expect(t).toContain('Baixe e instale o app (Android): https://exemplo.com/app');
    expect(t).toContain('E-mail: ana@exemplo.com');
    expect(textoDoConvite('Ana', 'a@b.com', 'x')).not.toContain('Baixe');
  });
  it('traduz os erros mais comuns', () => {
    expect(erroDoConvite('auth/email-already-in-use')).toMatch(/já tem conta/);
    expect(erroDoConvite('auth/operation-not-allowed')).toMatch(/desativado/);
    expect(erroDoConvite('auth/admin-restricted-operation')).toMatch(/Enable create/);
    expect(erroDoConvite('auth/algo-novo')).toContain('(código: auth/algo-novo)');
    expect(erroDoConvite('permission-denied')).toMatch(/regras/);
    expect(erroDoConvite('x')).toMatch(/Não foi possível/);
  });
});
