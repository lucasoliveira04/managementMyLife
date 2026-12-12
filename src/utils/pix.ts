export const TIPOS_PIX = ['CPF', 'CNPJ', 'E-mail', 'Telefone', 'Aleatória'] as const;

/** Mensagem de erro se a chave nao combina com o tipo; null se estiver ok. */
export function validarChavePix(tipo: string, chave: string): string | null {
  const t = chave.trim();
  const digitos = t.replace(/\D/g, '');
  switch (tipo) {
    case 'CPF':
      return digitos.length === 11 ? null : 'O CPF precisa ter 11 números.';
    case 'CNPJ':
      return digitos.length === 14 ? null : 'O CNPJ precisa ter 14 números.';
    case 'E-mail':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? null : 'Informe um e-mail válido.';
    case 'Telefone':
      return digitos.length >= 10 && digitos.length <= 13 ? null : 'Informe o telefone com DDD.';
    case 'Aleatória':
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)
        ? null
        : 'A chave aleatória tem o formato 8-4-4-4-12 (letras e números).';
    default:
      return 'Escolha o tipo da chave.';
  }
}

/** Guarda a chave como o banco espera: CPF/CNPJ/telefone so com numeros (telefone com +55), e-mail em minusculas. */
export function normalizarChavePix(tipo: string, chave: string): string {
  const t = chave.trim();
  if (tipo === 'CPF' || tipo === 'CNPJ') return t.replace(/\D/g, '');
  if (tipo === 'E-mail') return t.toLowerCase();
  if (tipo === 'Telefone') {
    const d = t.replace(/\D/g, '');
    return d.startsWith('55') && d.length >= 12 ? `+${d}` : `+55${d}`;
  }
  return t.toLowerCase();
}

/** Mostra a chave de forma legivel (CPF e CNPJ com pontuacao). */
export function formatarChavePix(tipo: string, chave: string): string {
  const d = chave.replace(/\D/g, '');
  if (tipo === 'CPF' && d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (tipo === 'CNPJ' && d.length === 14)
    return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return chave;
}
