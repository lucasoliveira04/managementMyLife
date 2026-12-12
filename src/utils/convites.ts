const LETRAS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Senha temporaria facil de digitar (sem 0/O, 1/l/I). Usa o gerador seguro quando o aparelho tem. */
export function gerarSenha(tamanho = 12): string {
  const sorteio = (max: number): number => {
    const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint32Array) => Uint32Array } }).crypto;
    if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] % max;
    return Math.floor(Math.random() * max);
  };
  return Array.from({ length: tamanho }, () => LETRAS[sorteio(LETRAS.length)]).join('');
}

export function validarConvite(nome: string, email: string, senha: string): string | null {
  if (!nome.trim()) return 'Informe o nome da pessoa.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Informe um e-mail válido.';
  if (senha.trim() && senha.trim().length < 6) return 'A senha precisa ter pelo menos 6 caracteres.';
  return null;
}

/** Mensagem pronta para mandar para a pessoa. */
export function textoDoConvite(nome: string, email: string, senha: string, linkDoApp?: string): string {
  return [
    `Oi, ${nome.trim().split(/\s+/)[0]}! Você foi convidado(a) para o Lucas Hub.`,
    '',
    ...(linkDoApp
      ? [`1) Baixe e instale o app (Android): ${linkDoApp}`, '   Na página, toque no arquivo .apk em "Assets".', '', '2) Entre com estes dados:']
      : []),
    `E-mail: ${email}`,
    `Senha temporária: ${senha}`,
    '',
    'Entre com esses dados. Se quiser trocar a senha, toque em "Esqueci a senha" na tela de login.',
  ].join('\n');
}

/** Traduz o erro do Firebase ao criar a conta. */
export function erroDoConvite(codigo?: string): string {
  codigo = codigo?.toLowerCase();
  switch (codigo) {
    case 'auth/email-already-in-use':
      return 'Esse e-mail já tem conta. Se a pessoa não aparece na lista, apague a conta no console do Firebase e tente de novo.';
    case 'auth/invalid-email':
      return 'E-mail inválido.';
    case 'auth/weak-password':
      return 'Senha fraca. Use pelo menos 6 caracteres.';
    case 'auth/operation-not-allowed':
      return 'O login por e-mail/senha está desativado no Firebase. Ative em Authentication > Sign-in method.';
    case 'auth/admin-restricted-operation':
      return 'A criação de contas está desligada no Firebase. Ligue "Enable create (sign-up)" em Authentication > Settings > User actions.';
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
    case 'auth/invalid-api-key':
      return 'A chave do Firebase deste app não é válida. Gere o app de novo com as variáveis EXPO_PUBLIC_* corretas.';
    case 'auth/unauthorized-domain':
      return 'Este endereço não está autorizado no Firebase. Adicione-o em Authentication > Settings > Authorized domains.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet.';
    case 'permission-denied':
      return 'Sem permissão. Publique as regras novas do Firestore (veja docs/usuarios.md).';
    default:
      return `Não foi possível criar a conta. Tente novamente.${codigo ? ` (código: ${codigo})` : ''}`;
  }
}
