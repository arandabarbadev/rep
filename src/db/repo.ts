import type { SQLiteDatabase } from 'expo-sqlite';

import type { ExerciseRow } from '@/types';

/** Todos los ejercicios vivos, orden alfabético español. La biblioteca cabe
 *  holgada en memoria (~900 filas): el filtrado vive en el store, no en SQL. */
export async function getAllExercises(db: SQLiteDatabase): Promise<ExerciseRow[]> {
  return db.getAllAsync<ExerciseRow>(
    'SELECT * FROM exercises WHERE deletedAt IS NULL ORDER BY name COLLATE NOCASE',
  );
}

export async function getSetting(db: SQLiteDatabase, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setSetting(
  db: SQLiteDatabase,
  key: string,
  value: string,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO settings (key, value, updatedAt) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt`,
    key,
    value,
    Date.now(),
  );
}
