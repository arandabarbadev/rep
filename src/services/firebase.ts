import { initializeApp } from 'firebase/app';
import { getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Firebase (fase 7) — OPCIONAL de verdad: si .env no trae configuración,
 * firebaseConfigured es false, no se inicializa NADA y la app entera sigue
 * funcionando sin cuenta ni nube (ley del pliego). La configuración vive solo
 * en variables de entorno; .env está fuera del repo (regla del pliego).
 */
const ENV = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(
  ENV.apiKey && ENV.authDomain && ENV.projectId && ENV.appId,
);

let auth: Auth | null = null;
let firestore: Firestore | null = null;

/** Instancias (una sola vez) o null si Firebase no está configurado. */
export function getFirebase(): { auth: Auth | null; firestore: Firestore | null } {
  if (!firebaseConfigured) return { auth: null, firestore: null };
  if (auth === null) {
    const app = initializeApp(ENV);
    // El patrón de persistencia del login entre aperturas que documenta
    // Firebase para React Native (AsyncStorage, autorizado por Rafa en fase 7).
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
    firestore = getFirestore(app);
  }
  return { auth, firestore };
}
