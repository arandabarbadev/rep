import { create } from 'zustand';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting, setSetting } from '@/db/repo';
import type { Units } from '@/types';

export type { Units } from '@/types';

interface SettingsState {
  loaded: boolean;
  units: Units;
  /** Ley del silencio (pliego): el sonido del temporizador es opt-in, apagado por defecto. */
  timerSound: boolean;
  init: (db: SQLiteDatabase) => Promise<void>;
  setUnits: (db: SQLiteDatabase, units: Units) => Promise<void>;
  setTimerSound: (db: SQLiteDatabase, on: boolean) => Promise<void>;
}

/** Ajustes del usuario, persistidos en SQLite (la fuente de verdad, no en el store). */
export const useSettingsStore = create<SettingsState>((set) => ({
  loaded: false,
  units: 'kg',
  timerSound: false,
  init: async (db) => {
    if (useSettingsStore.getState().loaded) return;
    const [units, sound] = await Promise.all([
      getSetting(db, 'units'),
      getSetting(db, 'timerSound'),
    ]);
    set({
      loaded: true,
      units: units === 'lb' ? 'lb' : 'kg',
      timerSound: sound === '1',
    });
  },
  setUnits: async (db, units) => {
    set({ units });
    await setSetting(db, 'units', units);
  },
  setTimerSound: async (db, on) => {
    set({ timerSound: on });
    await setSetting(db, 'timerSound', on ? '1' : '0');
  },
}));
