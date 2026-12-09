import { create } from 'zustand';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getAllExercises } from '@/db/repo';
import { EXERCISE_TYPES, type ExerciseRow, type ExerciseType } from '@/types';

export interface LibraryFilters {
  query: string;
  type: ExerciseType | null;
  muscleGroup: string | null;
  equipment: string | null;
}

interface LibraryState {
  loaded: boolean;
  items: ExerciseRow[];
  results: ExerciseRow[];
  filters: LibraryFilters;
  init: (db: SQLiteDatabase) => Promise<void>;
  /** Relee tras crear un ejercicio propio: aparecen en la biblioteca al instante. */
  reload: (db: SQLiteDatabase) => Promise<void>;
  setFilters: (patch: Partial<LibraryFilters>) => void;
}

/** Normaliza para buscar sin tildes ni mayúsculas: «biceps» encuentra «Bíceps». */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    // U+0300–U+036F: marcas diacríticas que quedan sueltas tras la descomposición NFD
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

/** Filtra una lista de ejercicios con los filtros de la biblioteca.
 *  Compartida por la pestaña Biblioteca y el selector de la Fase 3. */
export function filterExercises(items: ExerciseRow[], f: LibraryFilters): ExerciseRow[] {
  const q = normalize(f.query);
  return items.filter((e) => {
    if (f.type !== null && e.type !== f.type) return false;
    if (f.muscleGroup !== null && e.muscleGroup !== f.muscleGroup) return false;
    if (f.equipment !== null && e.equipment !== f.equipment) return false;
    if (q === '') return true;
    // El nombre inglés es alias de búsqueda (decisión del autor, fase 0).
    return (
      normalize(e.name).includes(q) ||
      (e.nameEn !== null && normalize(e.nameEn).includes(q))
    );
  });
}

/** La biblioteca vive en SQLite; este store la carga y la filtra en memoria. */
export const useLibraryStore = create<LibraryState>((set, get) => ({
  loaded: false,
  items: [],
  results: [],
  filters: { query: '', type: null, muscleGroup: null, equipment: null },
  init: async (db) => {
    if (get().loaded) return;
    const items = await getAllExercises(db);
    set({ loaded: true, items, results: filterExercises(items, get().filters) });
  },
  reload: async (db) => {
    const items = await getAllExercises(db);
    set({ loaded: true, items, results: filterExercises(items, get().filters) });
  },
  setFilters: (patch) => {
    const filters = { ...get().filters, ...patch };
    set({ filters, results: filterExercises(get().items, filters) });
  },
}));

/** Valores disponibles para las tres filas de filtros, en el orden del mundo. */
export function selectFacets(items: ExerciseRow[]): {
  types: ExerciseType[];
  muscleGroups: string[];
  equipment: string[];
} {
  const types = new Set<ExerciseType>();
  const muscleGroups = new Set<string>();
  const equipment = new Set<string>();
  for (const e of items) {
    types.add(e.type);
    if (e.muscleGroup !== null) muscleGroups.add(e.muscleGroup);
    if (e.equipment !== null) equipment.add(e.equipment);
  }
  const sortEs = (values: string[]) => values.sort((a, b) => a.localeCompare(b, 'es'));
  return {
    // Los tipos conservan el orden canónico del pliego, no el alfabético.
    types: EXERCISE_TYPES.filter((t) => types.has(t)),
    muscleGroups: sortEs([...muscleGroups]),
    equipment: sortEs([...equipment]),
  };
}
