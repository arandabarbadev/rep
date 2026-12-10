import { create } from 'zustand';
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  addSessionExercise,
  discardSession,
  finishSession,
  getActiveSession,
  logSet,
  saveEntryNote,
  saveSessionNotes,
  startSession,
  undoLastSet,
  type SessionView,
  type SetInput,
} from '@/db/repo';

interface SessionState {
  loaded: boolean;
  /** La sesión viva; null = no hay entrenamiento en curso. */
  active: SessionView | null;
  /** Entrada mostrada en el directo (un ejercicio a la vez, decisión del shape). */
  currentEntryId: string | null;
  init: (db: SQLiteDatabase) => Promise<void>;
  start: (db: SQLiteDatabase, routineId: string | null) => Promise<void>;
  addExercise: (db: SQLiteDatabase, exerciseId: string) => Promise<void>;
  setCurrent: (entryId: string) => void;
  markSet: (db: SQLiteDatabase, entryId: string, input: SetInput) => Promise<void>;
  undoLast: (db: SQLiteDatabase, entryId: string) => Promise<void>;
  saveEntryNote: (db: SQLiteDatabase, entryId: string, note: string) => Promise<void>;
  saveNotes: (db: SQLiteDatabase, notes: string) => Promise<void>;
  finish: (db: SQLiteDatabase) => Promise<void>;
  discard: (db: SQLiteDatabase) => Promise<void>;
}

/**
 * Sesión activa (fase 4). SQLite es la fuente de verdad: cada serie marcada
 * escribe en session_sets y el store solo refleja lo leído de vuelta. Cerrar
 * la app a mitad de entrenamiento no pierde nada: la sesión sin terminar se
 * recupera al volver.
 */
export const useSessionStore = create<SessionState>((set, get) => ({
  loaded: false,
  active: null,
  currentEntryId: null,

  init: async (db) => {
    if (get().loaded) return;
    const active = await getActiveSession(db);
    set({
      loaded: true,
      active,
      currentEntryId: active?.entries[0]?.id ?? null,
    });
  },

  start: async (db, routineId) => {
    const active = await startSession(db, routineId);
    set({ active, currentEntryId: active.entries[0]?.id ?? null });
  },

  addExercise: async (db, exerciseId) => {
    const { active } = get();
    if (!active) return;
    await addSessionExercise(db, active.id, exerciseId);
    const fresh = await getActiveSession(db);
    // El añadido va al final: el directo salta a él.
    set({ active: fresh, currentEntryId: fresh?.entries[fresh.entries.length - 1]?.id ?? null });
  },

  setCurrent: (entryId) => set({ currentEntryId: entryId }),

  markSet: async (db, entryId, input) => {
    await logSet(db, entryId, input);
    const fresh = await getActiveSession(db);
    set({ active: fresh, currentEntryId: entryId });
  },

  undoLast: async (db, entryId) => {
    await undoLastSet(db, entryId);
    const fresh = await getActiveSession(db);
    set({ active: fresh, currentEntryId: entryId });
  },

  saveEntryNote: async (db, entryId, note) => {
    await saveEntryNote(db, entryId, note);
    const fresh = await getActiveSession(db);
    set({ active: fresh, currentEntryId: entryId });
  },

  saveNotes: async (db, notes) => {
    const { active } = get();
    if (!active) return;
    await saveSessionNotes(db, active.id, notes);
    const fresh = await getActiveSession(db);
    set({ active: fresh });
  },

  finish: async (db) => {
    const { active } = get();
    if (!active) return;
    await finishSession(db, active.id);
    set({ active: null, currentEntryId: null });
  },

  discard: async (db) => {
    const { active } = get();
    if (!active) return;
    await discardSession(db, active.id);
    set({ active: null, currentEntryId: null });
  },
}));
