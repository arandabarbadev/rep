import type { SQLiteDatabase } from 'expo-sqlite';

import LIBRARY_JSON from '@/data/library.json';
import type { ExerciseRow } from '@/types';

/** Forma de una fila de src/data/library.json (generado por scripts/build-library.mjs). */
type LibrarySeed = Array<{
  id: string;
  name: string;
  nameEn: string | null;
  type: ExerciseRow['type'];
  muscleGroup: string | null;
  equipment: string | null;
  origin: ExerciseRow['origin'];
}>;

const LIBRARY = LIBRARY_JSON as unknown as LibrarySeed;

/**
 * Siembra la biblioteca solo cuando la tabla está vacía (idempotente).
 * Los id son UUID v5 deterministas del ejercicio del dataset: re-sembrar tras
 * añadir ejercicios en una versión futura no rompe referencias existentes.
 */
export async function seedLibraryIfEmpty(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM exercises');
  if ((row?.n ?? 0) > 0) return;

  const now = Date.now();
  await db.withTransactionAsync(async () => {
    const stmt = await db.prepareAsync(
      `INSERT OR IGNORE INTO exercises
         (id, name, nameEn, type, muscleGroup, equipment, origin, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    try {
      for (const e of LIBRARY) {
        await stmt.executeAsync(
          e.id, e.name, e.nameEn, e.type, e.muscleGroup, e.equipment, e.origin, now, now,
        );
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
}
