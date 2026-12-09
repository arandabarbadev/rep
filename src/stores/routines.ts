import { create } from 'zustand';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getRoutines, type RoutineSummary } from '@/db/repo';

interface RoutinesState {
  loaded: boolean;
  list: RoutineSummary[];
  /** Sube con cada refresco: las pantallas de detalle lo vigilan para releerse. */
  version: number;
  refresh: (db: SQLiteDatabase) => Promise<void>;
}

/** Las rutinas viven en SQLite; este store expone la lista y un contador de
 *  versión para que detalle y editor se relean tras cada mutación. */
export const useRoutinesStore = create<RoutinesState>((set) => ({
  loaded: false,
  list: [],
  version: 0,
  refresh: async (db) => {
    const list = await getRoutines(db);
    set((s) => ({ loaded: true, list, version: s.version + 1 }));
  },
}));
