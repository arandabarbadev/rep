/**
 * Completar el tipado de `getReactNativePersistence` en 'firebase/auth'.
 *
 * POR QUÉ: en runtime Metro resuelve la condición "react-native" del exports
 * map de @firebase/auth (dist/rn/index.js) y la función existe y funciona; pero
 * TypeScript resuelve primero la condición "types" del exports map
 * (auth-public.d.ts), donde firebase v13 no re-exporta este símbolo. Este
 * archivo declara exactamente la firma oficial que el paquete trae en
 * @firebase/auth/dist/rn/index.rn.d.ts — no inventa nada, solo la expone.
 */
declare module 'firebase/auth' {
  import type { Persistence } from '@firebase/auth';

  /**
   * Envoltorio de AsyncStorage para la persistencia del login en React Native
   * (patrón oficial de Firebase; v2 de async-storage usa el import default).
   */
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}

// Convierte este archivo en MÓDULO: así el declare module de arriba es un
// AUGMENT (se fusiona con los tipos reales del paquete), no un reemplazo.
export {};
