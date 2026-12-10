import * as Haptics from 'expo-haptics';
import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
} from 'expo-audio';

import { useSettingsStore } from '@/stores/settings';

// El beep nace por código: scripts/generate-beep.mjs (nada binario de internet).
const BEEP_SOURCE = require('../../assets/sounds/beep.wav');

let beepPlayer: AudioPlayer | null = null;

/**
 * LEY DEL PLIEGO: configurar la sesión de audio UNA VEZ, en modo mezcla.
 * iOS → mixWithOthers: el beep suena SOBRE Spotify, sin pausarlo.
 * Android → mixWithOthers NO pide foco de audio: nada que interrumpir.
 * No pedimos reproducción en segundo plano: en segundo plano avisa la
 * notificación local, que es del sistema y tampoco toca la música.
 */
export async function configureAudioSession(): Promise<void> {
  try {
    await setAudioModeAsync({
      interruptionMode: 'mixWithOthers',
      playsInSilentMode: true,
      shouldPlayInBackground: false,
    });
  } catch {
    // Si el modo falla (p.ej. web), la app sigue: el aviso principal es háptico.
  }
}

/** Doble campanada (solo si el usuario la activó en ajustes — opt-in del pliego). */
export function playBeep(): void {
  if (!useSettingsStore.getState().timerSound) return;
  try {
    if (beepPlayer === null) beepPlayer = createAudioPlayer(BEEP_SOURCE);
    beepPlayer.seekTo(0);
    beepPlayer.play();
  } catch {
    // Sin sonido antes que sin entrenamiento.
  }
}

/** El aviso principal del temporizador (pliego): vibración háptica. */
export async function hapticAlert(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Dispositivo sin motor de vibración: la notificación local sigue siendo el aviso.
  }
}

/** El aviso completo de fin de descanso con la app en primer plano. */
export function restAlert(): void {
  void hapticAlert();
  playBeep();
}

/** Táctil menor: marcar serie / ronda. */
export function hapticTick(): void {
  try {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // sin motor, sin drama
  }
}
