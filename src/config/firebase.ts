import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence, inMemoryPersistence, type Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const isNew = getApps().length === 0;
export const app = isNew ? initializeApp(firebaseConfig) : getApp();

// No celular a sessao fica salva no AsyncStorage; na web usa o padrao do SDK.
export const auth =
  isNew && Platform.OS !== 'web'
    ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
    : getAuth(app);

// No celular (React Native) o streaming padrao do Firestore costuma nao conectar: o app abre, mas
// as listas voltam vazias do cache, sem erro. Long polling forcado resolve. Na web nao precisa.
export const db =
  isNew && Platform.OS !== 'web'
    ? initializeFirestore(app, { experimentalForceLongPolling: true })
    : getFirestore(app);

/**
 * Auth de um segundo app, so para criar contas de convidados sem derrubar a sessao do dono:
 * criar um usuario no Firebase entra com ele, e isso aconteceria no app principal.
 * Fica so na memoria (nao salva sessao).
 */
let authConvites: Auth | null = null;
export function getAuthConvites(): Auth {
  if (!authConvites) {
    const secundario = getApps().find((a) => a.name === 'convites') ?? initializeApp(firebaseConfig, 'convites');
    authConvites = initializeAuth(secundario, { persistence: inMemoryPersistence });
  }
  return authConvites;
}
