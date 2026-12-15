import { create } from 'zustand';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import { firebaseConfigured, getFirebase } from '@/services/firebase';

export interface AuthUser {
  uid: string;
  email: string | null;
}

/** El error de Firebase en la voz de la app, no en la de su consola. */
export function authErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Esa cuenta ya existe — inicia sesión con ella.';
    case 'auth/invalid-email':
      return 'Ese email no parece válido.';
    case 'auth/weak-password':
      return 'La contraseña necesita al menos 6 caracteres.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email o contraseña incorrectos.';
    case 'auth/network-request-failed':
      return 'Sin conexión: comprueba tu red e inténtalo otra vez.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos: espera un poco antes de volver a probar.';
    default:
      return 'No se pudo completar. Inténtalo otra vez.';
  }
}

interface AuthState {
  configured: boolean;
  user: AuthUser | null;
  /** false hasta que Firebase dice la primera palabra (inmediato sin configuración). */
  ready: boolean;
  /** Suscripción al estado de sesión; devuelve el unsubscribe. */
  init: () => () => void;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

/** Login OPCIONAL (pliego): sin cuenta, la app funciona completa igual. */
export const useAuthStore = create<AuthState>((set) => ({
  configured: firebaseConfigured,
  user: null,
  ready: !firebaseConfigured,

  init: () => {
    const { auth } = getFirebase();
    if (!auth) {
      set({ ready: true });
      return () => {};
    }
    return onAuthStateChanged(auth, (u) => {
      set({ ready: true, user: u ? { uid: u.uid, email: u.email } : null });
    });
  },

  signUp: async (email, password) => {
    const { auth } = getFirebase();
    if (!auth) throw new Error('firebase-no-configurado');
    await createUserWithEmailAndPassword(auth, email.trim(), password);
  },

  signIn: async (email, password) => {
    const { auth } = getFirebase();
    if (!auth) throw new Error('firebase-no-configurado');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  },

  signOut: async () => {
    const { auth } = getFirebase();
    if (!auth) return;
    await signOut(auth);
    set({ user: null });
  },
}));
