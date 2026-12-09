import type { SQLiteDatabase } from 'expo-sqlite';

import { uuid } from '@/util/uuid';
import type { PlanTarget } from '@/util/plan';
import type { ExerciseRow, ExerciseType } from '@/types';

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

/* ================= Rutinas ================= */

export interface RoutineSummary {
  id: string;
  name: string;
  exerciseCount: number;
  updatedAt: number;
}

export interface RoutineItemView extends PlanTarget {
  id: string;
  position: number;
  exerciseId: string;
  exerciseName: string;
  exerciseType: PlanTarget['type'];
  exerciseEquipment: string | null;
}

export interface RoutineDetailView {
  id: string;
  name: string;
  items: RoutineItemView[];
  updatedAt: number;
}

/** Ítems de una rutina a guardar (el id se asigna al insertar). */
export type RoutineItemInput = PlanTarget & { exerciseId: string };

export async function getRoutines(db: SQLiteDatabase): Promise<RoutineSummary[]> {
  return db.getAllAsync<RoutineSummary>(
    `SELECT r.id, r.name, r.updatedAt,
       (SELECT COUNT(*) FROM routine_items ri
         WHERE ri.routineId = r.id AND ri.deletedAt IS NULL) AS exerciseCount
     FROM routines r
     WHERE r.deletedAt IS NULL
     ORDER BY r.updatedAt DESC`,
  );
}

export async function getRoutineDetail(
  db: SQLiteDatabase,
  id: string,
): Promise<RoutineDetailView | null> {
  const routine = await db.getFirstAsync<{ id: string; name: string; updatedAt: number }>(
    'SELECT id, name, updatedAt FROM routines WHERE id = ? AND deletedAt IS NULL',
    id,
  );
  if (!routine) return null;
  const items = await db.getAllAsync<RoutineItemView>(
    `SELECT ri.id, ri.position, ri.exerciseId, ri.setsTarget, ri.repsTarget,
            ri.durationSecTarget, ri.restSec,
            e.name AS exerciseName, e.type AS exerciseType, e.equipment AS exerciseEquipment
     FROM routine_items ri
     JOIN exercises e ON e.id = ri.exerciseId
     WHERE ri.routineId = ? AND ri.deletedAt IS NULL
     ORDER BY ri.position`,
    id,
  );
  return { ...routine, items };
}

async function insertItems(
  db: SQLiteDatabase,
  routineId: string,
  items: RoutineItemInput[],
): Promise<void> {
  const now = Date.now();
  const stmt = await db.prepareAsync(
    `INSERT INTO routine_items
       (id, routineId, exerciseId, position, setsTarget, repsTarget, durationSecTarget,
        restSec, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  try {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      await stmt.executeAsync(
        uuid(), routineId, it.exerciseId, i,
        it.setsTarget, it.repsTarget, it.durationSecTarget, it.restSec,
        now, now,
      );
    }
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function createRoutine(
  db: SQLiteDatabase,
  name: string,
  items: RoutineItemInput[],
): Promise<string> {
  const id = uuid();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT INTO routines (id, name, createdAt, updatedAt) VALUES (?, ?, ?, ?)',
      id, name, now, now,
    );
    await insertItems(db, id, items);
  });
  return id;
}

export async function updateRoutine(
  db: SQLiteDatabase,
  id: string,
  name: string,
  items: RoutineItemInput[],
): Promise<void> {
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    // Borrado lógico de los ítems antiguos: la historia queda para la sincronización (fase 7).
    await db.runAsync(
      'UPDATE routine_items SET deletedAt = ?, updatedAt = ? WHERE routineId = ? AND deletedAt IS NULL',
      now, now, id,
    );
    await db.runAsync(
      'UPDATE routines SET name = ?, updatedAt = ? WHERE id = ?',
      name, now, id,
    );
    await insertItems(db, id, items);
  });
}

export async function duplicateRoutine(db: SQLiteDatabase, id: string): Promise<string | null> {
  const source = await getRoutineDetail(db, id);
  if (!source) return null;
  const baseName = source.name.replace(/ \(copia\)$/, '');
  const copyName = `${baseName} (copia)`.slice(0, 60);
  return createRoutine(
    db,
    copyName,
    source.items.map((it) => ({
      exerciseId: it.exerciseId,
      type: it.type,
      setsTarget: it.setsTarget,
      repsTarget: it.repsTarget,
      durationSecTarget: it.durationSecTarget,
      restSec: it.restSec,
    })),
  );
}

export async function softDeleteRoutine(db: SQLiteDatabase, id: string): Promise<void> {
  const now = Date.now();
  await db.runAsync(
    'UPDATE routines SET deletedAt = ?, updatedAt = ? WHERE id = ? AND deletedAt IS NULL',
    now, now, id,
  );
}

/* ================= Ejercicios propios ================= */

export async function createOwnExercise(
  db: SQLiteDatabase,
  input: { name: string; type: ExerciseType; muscleGroup: string | null; equipment: string | null },
): Promise<string> {
  const id = uuid();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO exercises (id, name, nameEn, type, muscleGroup, equipment, origin, createdAt, updatedAt)
     VALUES (?, ?, NULL, ?, ?, ?, 'propio', ?, ?)`,
    id, input.name.trim(), input.type, input.muscleGroup?.trim() || null,
    input.equipment?.trim() || null, now, now,
  );
  return id;
}
