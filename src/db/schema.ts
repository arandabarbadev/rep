import type { SQLiteDatabase } from 'expo-sqlite';

import { seedLibraryIfEmpty } from '@/db/seed';

export const DATABASE_NAME = 'rep.db';
export const DATABASE_VERSION = 3;

/**
 * Fuente de verdad local (pliego): TODA entidad de dominio lleva id UUID,
 * createdAt, updatedAt y deletedAt (borrado lógico) para poder sincronizar
 * después (fase 7). settings es configuración clave-valor, no entidad de dominio.
 */
const DDL_V1 = `
CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  nameEn TEXT,
  type TEXT NOT NULL,
  muscleGroup TEXT,
  equipment TEXT,
  origin TEXT NOT NULL DEFAULT 'biblioteca',
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  deletedAt INTEGER
);
CREATE INDEX IF NOT EXISTS idx_exercises_name ON exercises(name);
CREATE INDEX IF NOT EXISTS idx_exercises_type ON exercises(type);

CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  deletedAt INTEGER
);

-- Ejercicios de una rutina, en orden, con su objetivo. El tipo del ejercicio
-- decide qué columnas del objetivo importan (series/reps en fuerza, duración en cardio…).
CREATE TABLE IF NOT EXISTS routine_items (
  id TEXT PRIMARY KEY NOT NULL,
  routineId TEXT NOT NULL REFERENCES routines(id),
  exerciseId TEXT NOT NULL REFERENCES exercises(id),
  position INTEGER NOT NULL,
  setsTarget INTEGER,
  repsTarget INTEGER,
  durationSecTarget INTEGER,
  restSec INTEGER NOT NULL DEFAULT 90,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  deletedAt INTEGER
);
CREATE INDEX IF NOT EXISTS idx_routine_items_routine ON routine_items(routineId);

-- La sesión suelta existe (decisión del shape, fase 1): routineId es nullable.
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY NOT NULL,
  routineId TEXT REFERENCES routines(id),
  startedAt INTEGER NOT NULL,
  endedAt INTEGER,
  durationSec INTEGER,
  notes TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  deletedAt INTEGER
);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(startedAt);

-- Un registro por ejercicio dentro de la sesión. restSec guarda el descanso
-- registrado (en combate, el descanso entre rondas).
CREATE TABLE IF NOT EXISTS session_entries (
  id TEXT PRIMARY KEY NOT NULL,
  sessionId TEXT NOT NULL REFERENCES sessions(id),
  exerciseId TEXT NOT NULL REFERENCES exercises(id),
  position INTEGER NOT NULL,
  restSec INTEGER,
  note TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  deletedAt INTEGER
);
CREATE INDEX IF NOT EXISTS idx_session_entries_session ON session_entries(sessionId);

-- Una fila por serie o intervalo; el tipo del ejercicio decide qué columnas se usan:
--   fuerza/calistenia → weightKg, reps, rpe
--   cardio            → durationSec, distanceM (el ritmo se calcula al mostrar)
--   movilidad         → durationSec
--   combate           → durationSec por ronda; las rondas = número de filas
CREATE TABLE IF NOT EXISTS session_sets (
  id TEXT PRIMARY KEY NOT NULL,
  entryId TEXT NOT NULL REFERENCES session_entries(id),
  position INTEGER NOT NULL,
  weightKg REAL,
  reps INTEGER,
  rpe REAL,
  durationSec INTEGER,
  distanceM REAL,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  deletedAt INTEGER
);
CREATE INDEX IF NOT EXISTS idx_session_sets_entry ON session_sets(entryId);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updatedAt INTEGER NOT NULL
);
`;

/** Migra la base de datos (escalera PRAGMA user_version) y siembra la biblioteca.
 *  Corre como onInit de SQLiteProvider, antes de renderizar nada (patrón de la doc oficial). */
export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let current = result?.user_version ?? 0;

  if (current < 1) {
    await db.execAsync(DDL_V1);
    current = 1;
  }

  // v2 (fase 4): la entrada de sesión CONGELA el objetivo del ejercicio al
  // arrancar — editar la rutina después jamás reescribe la historia, y la
  // sesión suelta también tiene plan propio.
  if (current < 2) {
    await db.execAsync(`
      ALTER TABLE session_entries ADD COLUMN setsTarget INTEGER;
      ALTER TABLE session_entries ADD COLUMN repsTarget INTEGER;
      ALTER TABLE session_entries ADD COLUMN durationSecTarget INTEGER;
    `);
    current = 2;
  }

  // v3 (fase 7): la cola de sincronización ES la base local — sesiones
  // terminadas con syncedAt a NULL esperan su UNA escritura a Firestore.
  if (current < 3) {
    await db.execAsync('ALTER TABLE sessions ADD COLUMN syncedAt INTEGER;');
    current = 3;
  }
  // Escalera de migraciones futuras: if (current < 4) { …; current = 4; }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  await seedLibraryIfEmpty(db);
}
