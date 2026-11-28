import { Platform } from 'react-native';
import { app } from './firebase';

/** Valores padrao do Remote Config (usados ate o primeiro fetch). */
export const remoteDefaults = {
  metaReservaMesesPadrao: 6,
  mensagemBoasVindas: '',
};

export type RemoteValues = typeof remoteDefaults;

/**
 * Servicos gratuitos extras do Firebase que funcionam no SDK JS (somente web):
 * App Check, Analytics e Remote Config. No celular (Expo Go) eles sao ignorados;
 * Crashlytics e Cloud Messaging nativos exigem um build com EAS.
 */
export async function iniciarServicosExtras(): Promise<RemoteValues> {
  if (Platform.OS !== 'web') return remoteDefaults;

  const siteKey = process.env.EXPO_PUBLIC_RECAPTCHA_SITE_KEY;
  if (siteKey) {
    const { initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }

  if (process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID) {
    const { getAnalytics, isSupported } = await import('firebase/analytics');
    if (await isSupported()) getAnalytics(app);
  }

  try {
    const rc = await import('firebase/remote-config');
    if (!(await rc.isSupported())) return remoteDefaults;
    const config = rc.getRemoteConfig(app);
    config.defaultConfig = remoteDefaults;
    config.settings.minimumFetchIntervalMillis = 3600000;
    await rc.fetchAndActivate(config);
    return {
      metaReservaMesesPadrao: rc.getNumber(config, 'metaReservaMesesPadrao'),
      mensagemBoasVindas: rc.getString(config, 'mensagemBoasVindas'),
    };
  } catch {
    return remoteDefaults;
  }
}
