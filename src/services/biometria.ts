import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

/**
 * Login por digital (somente celular).
 * A master secret so e guardada se voce ativar, no cofre do aparelho
 * (Keystore/Keychain) e protegida por biometria: so e lida apos a digital.
 */
const CHAVE_SECRET = 'minhavida_master_secret';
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

/** Confirma com a digital e guarda a secret no cofre. */
export async function ativarBiometria(secret: string): Promise<boolean> {
  if (!(await autenticar('Confirme sua digital para ativar'))) return false;
  try {
    await SecureStore.setItemAsync(CHAVE_SECRET, secret, {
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

/** Le a secret (o sistema pede a digital). null = falhou ou cancelou. */
export async function lerSecretComBiometria(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(CHAVE_SECRET, {
      requireAuthentication: true,
      authenticationPrompt: 'Entrar no Lucas Hub',
    });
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
