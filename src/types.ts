// Tipos del dominio de REP. Fase 1: alimentan la demo con datos de muestra.
// La fase 2 les añade UUID/createdAt/updatedAt/deletedAt (borrado lógico) al sentarlos en SQLite.

export type ExerciseType = 'fuerza' | 'calistenia' | 'cardio' | 'movilidad' | 'combate';

export const EXERCISE_TYPES: readonly ExerciseType[] = ['fuerza', 'calistenia', 'cardio', 'movilidad', 'combate'];

export type ExerciseOrigin = 'biblioteca' | 'propio';

/** Fila de ejercicios en SQLite (fase 2+): la fuente de verdad de la biblioteca. */
export interface ExerciseRow {
  id: string;
  name: string;
  nameEn: string | null;
  type: ExerciseType;
  muscleGroup: string | null;
  equipment: string | null;
  origin: ExerciseOrigin;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface Exercise {
  id: string;
  name: string;
  type: ExerciseType;
  equipment: string | null;
  /** Plan objetivo, ya redactado según el tipo (las fases 2+ sustituyen esto por campos reales). */
  plan: string;
  /** Series objetivo de la demo (fuerza/calistenia; en combate cuenta rondas). */
  setsTarget: number;
  /** Registro prellenado de cada serie (registro rápido: la sesión anterior). */
  setLog: string;
  /** Descanso configurable por ejercicio, en segundos. */
  restSec: number;
  /** Resultado de la última sesión (dato visible). */
  lastResult: string;
  /** Mejor récord (dato visible, en rojo de trabajo). */
  record: string;
  /** Alturas de la tira código de barras: una barra por sesión pasada. */
  historyHeights: number[];
}

export interface Routine {
  id: string;
  name: string;
  lastUsed: string;
  exercises: Exercise[];
}

export interface LoggedExercise {
  name: string;
  type: ExerciseType;
  /** Lo registrado en cada serie, tal como se pinta en el detalle. */
  logs: string[];
}

export interface SessionDetail {
  id: string;
  date: string;
  routineName: string;
  durationMin: number;
  /** Volumen total; null cuando no aplica (cardio/combate puros). */
  volumeKg: number | null;
  exercises: LoggedExercise[];
  note: string | null;
}
