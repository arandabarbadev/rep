import { create } from 'zustand';

import { restAlert } from '@/services/feedback';
import { cancelRestAlert, scheduleRestAlert } from '@/services/rest-timer';

/** Límites de los ±15 s del pliego: nunca menos de 15 s de descanso visible. */
const MIN_REST_SEC = 15;
const MAX_REST_SEC = 600;

interface RestState {
  running: boolean;
  /** Marca de tiempo (ms) del fin del descanso: reloj y notificación apuntan a ella. */
  endsAt: number;
  totalSec: number;
  label: string;
  start: (sec: number, label: string, exerciseName: string) => Promise<void>;
  adjust: (deltaSec: number, exerciseName: string) => Promise<void>;
  stop: () => Promise<void>;
  /** Fin del descanso detectado en primer plano. La háptica solo suena si
   *  llegó a tiempo (si hace más de 2 s, la notificación ya avisó). */
  resolveEnd: () => Promise<void>;
}

/**
 * Descanso en curso. El estado en pantalla vive aquí; el AVISO vive en el
 * sistema (notificación programada), por eso la alarma llega aunque la app
 * esté cerrada. Límite honesto documentado: si matas la app a mitad de
 * descanso, la notificación llega igual pero el reloj en pantalla no se
 * recupera al reabrirla.
 */
export const useRestStore = create<RestState>((set, get) => ({
  running: false,
  endsAt: 0,
  totalSec: 0,
  label: '',

  start: async (sec, label, exerciseName) => {
    if (sec <= 0) return;
    await cancelRestAlert();
    const endsAt = Date.now() + sec * 1000;
    set({ running: true, endsAt, totalSec: sec, label });
    await scheduleRestAlert(sec, exerciseName);
  },

  adjust: async (deltaSec, exerciseName) => {
    const { running, endsAt } = get();
    if (!running) return;
    const remaining = Math.round((endsAt - Date.now()) / 1000) + deltaSec;
    const clamped = Math.min(MAX_REST_SEC, Math.max(MIN_REST_SEC, remaining));
    await cancelRestAlert();
    set({ endsAt: Date.now() + clamped * 1000, totalSec: clamped });
    await scheduleRestAlert(clamped, exerciseName);
  },

  stop: async () => {
    await cancelRestAlert();
    set({ running: false, endsAt: 0, totalSec: 0, label: '' });
  },

  resolveEnd: async () => {
    const { running, endsAt } = get();
    if (!running) return;
    if (Date.now() - endsAt < 2000) restAlert();
    await get().stop();
  },
}));
