// Tipos del dominio de REP.

export type ExerciseType = 'fuerza' | 'calistenia' | 'cardio' | 'movilidad' | 'combate';

export const EXERCISE_TYPES: readonly ExerciseType[] = ['fuerza', 'calistenia', 'cardio', 'movilidad', 'combate'];

export type ExerciseOrigin = 'biblioteca' | 'propio';

/** Unidades de peso del usuario; el almacenamiento es SIEMPRE en kg. */
export type Units = 'kg' | 'lb';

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
