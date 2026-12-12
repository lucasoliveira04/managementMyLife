import { createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { auth, getAuthConvites } from '../config/firebase';
import * as fs from './firestore';

/**
 * Cria a conta da pessoa (e-mail + senha) e libera o acesso dela na lista de convidados.
 * A conta nasce num auth separado, entao a sessao do dono continua aberta.
 * Devolve o uid criado.
 */
export async function criarConvidado(nome: string, email: string, senha: string): Promise<string> {
  const emailLimpo = email.trim().toLowerCase();
  const authSecundario = getAuthConvites();
  const cred = await createUserWithEmailAndPassword(authSecundario, emailLimpo, senha);
  const uid = cred.user.uid;
  await signOut(authSecundario).catch(() => {});
  await fs.salvarConvidado(uid, {
    nome: nome.trim(),
    email: emailLimpo,
    ativo: true,
    criadoEm: new Date().toISOString(),
  });
  return uid;
}

/** Manda para o e-mail da pessoa o link para criar uma senha nova. */
export async function enviarRedefinicao(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}
