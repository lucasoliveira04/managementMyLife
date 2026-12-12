import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

/**
 * Login por digital (somente celular).
 * O e-mail e a senha so sao guardados se a pessoa ativar, no cofre do aparelho
 * (Keystore/Keychain) e protegidos por biometria: so sao lidos apos a digital.
 */
const CHAVE_SECRET = 'minhavida_master_secret';
// Versoes antigas guardavam so a senha (a conta unica); nesse caso o e-mail vem desta variavel.
const EMAIL_LEGADO = process.env.EXPO_PUBLIC_LOGIN_EMAIL ?? '';

export interface Credencial {
  email: string;
  senha: string;
}
const CHAVE_ATIVA = 'minhavida_biometria_ativa';

const nativo = Platform.OS !== 'web';

/** O aparelho tem sensor e uma digital/rosto cadastrado? */
export async function biometriaDisponivel(): Promise<boolean> {
  if (!nativo) return false;
  try {
    return (
      (await LocalAuthentication.hasHardwareAsync()) &&
      (await LocalAuthentication.isEnrolledAsync())
    );
  } catch {
    return false;
  }
}

/** O usuario ja ativou o login por digital? */
export async function biometriaAtiva(): Promise<boolean> {
  if (!nativo) return false;
  try {
    return (await SecureStore.getItemAsync(CHAVE_ATIVA)) === '1';
  } catch {
    return false;
  }
}

/** Pede a digital. true = autenticou. */
export async function autenticar(mensagem: string): Promise<boolean> {
  try {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: mensagem,
      cancelLabel: 'Cancelar',
    });
    return r.success;
  } catch {
    return false;
  }
}

/** Confirma com a digital e guarda e-mail e senha no cofre. */
export async function ativarBiometria(credencial: Credencial): Promise<boolean> {
  if (!(await autenticar('Confirme sua digital para ativar'))) return false;
  try {
    await SecureStore.setItemAsync(CHAVE_SECRET, JSON.stringify(credencial), {
      requireAuthentication: true,
      authenticationPrompt: 'Confirme sua digital',
    });
    await SecureStore.setItemAsync(CHAVE_ATIVA, '1');
    return true;
  } catch {
    await desativarBiometria();
    return false;
  }
}

/** Interpreta o que esta no cofre: JSON {email, senha} ou, nas versoes antigas, so a senha. */
export function lerCredencialGuardada(bruto: string | null): Credencial | null {
  if (!bruto) return null;
  try {
    const v = JSON.parse(bruto);
    if (v && typeof v.email === 'string' && typeof v.senha === 'string') return v;
  } catch {
    // senha pura (formato antigo)
  }
  return EMAIL_LEGADO ? { email: EMAIL_LEGADO, senha: bruto } : null;
}

/** Le a credencial (o sistema pede a digital). null = falhou ou cancelou. */
export async function lerCredencialComBiometria(): Promise<Credencial | null> {
  try {
    return lerCredencialGuardada(
      await SecureStore.getItemAsync(CHAVE_SECRET, {
        requireAuthentication: true,
        authenticationPrompt: 'Entrar no Lucas Hub',
      }),
    );
  } catch {
    return null;
  }
}

export async function desativarBiometria(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(CHAVE_SECRET);
    await SecureStore.deleteItemAsync(CHAVE_ATIVA);
  } catch {
    // nada a fazer
  }
}
