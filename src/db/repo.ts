import type { SQLiteDatabase } from 'expo-sqlite';

import { uuid } from '@/util/uuid';
import { defaultTarget, type PlanTarget } from '@/util/plan';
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

/* ================= Sesiones (fase 4) ================= */

/** Serie registrada (session_sets), tal como se pinta. */
export interface SetView {
  id: string;
  position: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  durationSec: number | null;
  distanceM: number | null;
}

/** Entrada de la sesión: el ejercicio con su plan CONGELADO y sus series. */
export interface SessionEntryView extends PlanTarget {
  id: string;
  exerciseId: string;
  position: number;
  name: string;
  equipment: string | null;
  note: string | null;
  sets: SetView[];
}

/** Sesión con todo su contenido. */
export interface SessionView {
  id: string;
  routineId: string | null;
  routineName: string | null;
  startedAt: number;
  endedAt: number | null;
  durationSec: number | null;
  notes: string | null;
  /** Marca de tiempo del último cambio local — decide los conflictos (pliego: gana el más reciente). */
  updatedAt: number;
  entries: SessionEntryView[];
}

const ENTRY_SELECT = `
  SELECT se.id, se.exerciseId, se.position, se.restSec, se.note,
         se.setsTarget, se.repsTarget, se.durationSecTarget,
         e.name, e.type, e.equipment
  FROM session_entries se
  JOIN exercises e ON e.id = se.exerciseId
  WHERE se.sessionId = ? AND se.deletedAt IS NULL
  ORDER BY se.position`;

function entryFromRow(row: Record<string, unknown>, sets: SetView[]): SessionEntryView {
  return {
    id: row.id as string,
    exerciseId: row.exerciseId as string,
    position: row.position as number,
    name: row.name as string,
    equipment: row.equipment as string | null,
    note: row.note as string | null,
    type: row.type as PlanTarget['type'],
    setsTarget: row.setsTarget as number | null,
    repsTarget: row.repsTarget as number | null,
    durationSecTarget: row.durationSecTarget as number | null,
    restSec: row.restSec as number,
    sets,
  };
}

async function loadSessionView(
  db: SQLiteDatabase,
  session: { id: string; routineId: string | null; startedAt: number; endedAt: number | null; durationSec: number | null; notes: string | null; updatedAt: number },
  routineName: string | null,
): Promise<SessionView> {
  const entriesRaw = await db.getAllAsync<Record<string, unknown>>(ENTRY_SELECT, session.id);
  const setsRaw = await db.getAllAsync<SetView & { entryId: string }>(
    `SELECT ss.id, ss.entryId, ss.position, ss.weightKg, ss.reps, ss.rpe, ss.durationSec, ss.distanceM
     FROM session_sets ss
     JOIN session_entries se ON se.id = ss.entryId
     WHERE se.sessionId = ? AND ss.deletedAt IS NULL AND se.deletedAt IS NULL
     ORDER BY ss.position`,
    session.id,
  );
  const byEntry = new Map<string, SetView[]>();
  for (const s of setsRaw) {
    const list = byEntry.get(s.entryId) ?? [];
    list.push(s);
    byEntry.set(s.entryId, list);
  }
  return {
    ...session,
    routineName,
    entries: entriesRaw.map((r) => entryFromRow(r, byEntry.get(r.id as string) ?? [])),
  };
}

/** La sesión sin terminar (máx. una viva); null si no hay entrenamiento en curso. */
export async function getActiveSession(db: SQLiteDatabase): Promise<SessionView | null> {
  const row = await db.getFirstAsync<{
    id: string; routineId: string | null; startedAt: number; endedAt: number | null;
    durationSec: number | null; notes: string | null; updatedAt: number; routineName: string | null;
  }>(
    `SELECT s.id, s.routineId, s.startedAt, s.endedAt, s.durationSec, s.notes, s.updatedAt, r.name AS routineName
     FROM sessions s LEFT JOIN routines r ON r.id = s.routineId
     WHERE s.endedAt IS NULL AND s.deletedAt IS NULL
     ORDER BY s.startedAt DESC LIMIT 1`,
  );
  if (!row) return null;
  return loadSessionView(db, row, row.routineName);
}

/** Arranca una sesión. Con rutina: las entradas nacen del plan CONGELADO.
 *  Si ya hay una viva, se devuelve tal cual (nunca dos directos a la vez). */
export async function startSession(
  db: SQLiteDatabase,
  routineId: string | null,
): Promise<SessionView> {
  const existing = await getActiveSession(db);
  if (existing) return existing;

  const id = uuid();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO sessions (id, routineId, startedAt, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?)`,
      id, routineId, now, now, now,
    );
    if (routineId === null) return;

    const items = await db.getAllAsync<{
      exerciseId: string; position: number; setsTarget: number | null;
      repsTarget: number | null; durationSecTarget: number | null; restSec: number;
      type: ExerciseType;
    }>(
      `SELECT ri.exerciseId, ri.position, ri.setsTarget, ri.repsTarget,
              ri.durationSecTarget, ri.restSec, e.type
       FROM routine_items ri JOIN exercises e ON e.id = ri.exerciseId
       WHERE ri.routineId = ? AND ri.deletedAt IS NULL
       ORDER BY ri.position`,
      routineId,
    );
    const stmt = await db.prepareAsync(
      `INSERT INTO session_entries
         (id, sessionId, exerciseId, position, restSec, setsTarget, repsTarget,
          durationSecTarget, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    try {
      for (const it of items) {
        await stmt.executeAsync(
          uuid(), id, it.exerciseId, it.position, it.restSec,
          it.setsTarget, it.repsTarget, it.durationSecTarget, now, now,
        );
      }
    } finally {
      await stmt.finalizeAsync();
    }
  });
  const created = await getActiveSession(db);
  // getActiveSession solo puede devolver la recién creada (la transacción acabó).
  return created!;
}

/** Añade un ejercicio a la sesión viva (sesión suelta o al vuelo en una rutina). */
export async function addSessionExercise(
  db: SQLiteDatabase,
  sessionId: string,
  exerciseId: string,
): Promise<void> {
  const ex = await db.getFirstAsync<{ type: ExerciseType }>(
    'SELECT type FROM exercises WHERE id = ?',
    exerciseId,
  );
  if (!ex) return;
  const plan = defaultTarget(ex.type);
  const pos = await db.getFirstAsync<{ next: number }>(
    `SELECT COALESCE(MAX(position) + 1, 0) AS next FROM session_entries
     WHERE sessionId = ? AND deletedAt IS NULL`,
    sessionId,
  );
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO session_entries
       (id, sessionId, exerciseId, position, restSec, setsTarget, repsTarget,
        durationSecTarget, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    uuid(), sessionId, exerciseId, pos?.next ?? 0, plan.restSec,
    plan.setsTarget, plan.repsTarget, plan.durationSecTarget, now, now,
  );
}

export interface SetInput {
  weightKg?: number | null;
  reps?: number | null;
  rpe?: number | null;
  durationSec?: number | null;
  distanceM?: number | null;
}

/** Marca una serie: escribe de verdad en session_sets. */
export async function logSet(db: SQLiteDatabase, entryId: string, input: SetInput): Promise<void> {
  const pos = await db.getFirstAsync<{ next: number }>(
    `SELECT COALESCE(MAX(position) + 1, 0) AS next FROM session_sets
     WHERE entryId = ? AND deletedAt IS NULL`,
    entryId,
  );
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO session_sets
       (id, entryId, position, weightKg, reps, rpe, durationSec, distanceM, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    uuid(), entryId, pos?.next ?? 0,
    input.weightKg ?? null, input.reps ?? null, input.rpe ?? null,
    input.durationSec ?? null, input.distanceM ?? null, now, now,
  );
}

/** Deshace la última serie marcada de la entrada (borrado lógico). */
export async function undoLastSet(db: SQLiteDatabase, entryId: string): Promise<void> {
  const last = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM session_sets WHERE entryId = ? AND deletedAt IS NULL
     ORDER BY position DESC LIMIT 1`,
    entryId,
  );
  if (!last) return;
  const now = Date.now();
  await db.runAsync(
    'UPDATE session_sets SET deletedAt = ?, updatedAt = ? WHERE id = ?',
    now, now, last.id,
  );
}

export async function saveEntryNote(
  db: SQLiteDatabase,
  entryId: string,
  note: string,
): Promise<void> {
  await db.runAsync(
    'UPDATE session_entries SET note = ?, updatedAt = ? WHERE id = ?',
    note.trim() || null, Date.now(), entryId,
  );
}

export async function saveSessionNotes(
  db: SQLiteDatabase,
  sessionId: string,
  notes: string,
): Promise<void> {
  await db.runAsync(
    'UPDATE sessions SET notes = ?, updatedAt = ? WHERE id = ?',
    notes.trim() || null, Date.now(), sessionId,
  );
}

/** Termina la sesión: sella endedAt y su duración real. */
export async function finishSession(db: SQLiteDatabase, sessionId: string): Promise<void> {
  const row = await db.getFirstAsync<{ startedAt: number }>(
    'SELECT startedAt FROM sessions WHERE id = ?',
    sessionId,
  );
  const now = Date.now();
  const durationSec = row ? Math.max(0, Math.round((now - row.startedAt) / 1000)) : 0;
  await db.runAsync(
    'UPDATE sessions SET endedAt = ?, durationSec = ?, updatedAt = ? WHERE id = ?',
    now, durationSec, now, sessionId,
  );
}

/** Descarta la sesión viva con todo su contenido (borrado lógico, cadena de sync). */
export async function discardSession(db: SQLiteDatabase, sessionId: string): Promise<void> {
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'UPDATE session_sets SET deletedAt = ?, updatedAt = ? WHERE entryId IN (SELECT id FROM session_entries WHERE sessionId = ?)',
      now, now, sessionId,
    );
    await db.runAsync(
      'UPDATE session_entries SET deletedAt = ?, updatedAt = ? WHERE sessionId = ?',
      now, now, sessionId,
    );
    await db.runAsync(
      'UPDATE sessions SET deletedAt = ?, updatedAt = ? WHERE id = ?',
      now, now, sessionId,
    );
  });
}

/** Estadísticas visibles de un ejercicio (pliego: última sesión y mejor récord). */
export interface ExerciseStats {
  /** Última serie registrada de este ejercicio, la más reciente. */
  last: SetView | null;
  /** Bloque de combate más reciente: rondas y duración de ronda. */
  lastCombat: { rounds: number; roundSec: number } | null;
  /** Récord según el tipo (el mayor de su materia). */
  record: SetView | null;
  /** Rondas máximas en una sola sesión (combate). */
  recordRounds: number;
  /** Volumen total por sesión, de la más vieja a la más reciente (tira código de barras). */
  volumeHistory: number[];
}

export async function getExerciseStats(
  db: SQLiteDatabase,
  exerciseId: string,
  type: ExerciseType,
  /** La sesión en curso: ANTERIOR la excluye (es «la última sesión», no la de hoy);
   *  RÉCORD y la tira de volumen son globales y se recalculan en vivo. */
  excludeSessionId: string | null = null,
): Promise<ExerciseStats> {
  const base = `FROM session_sets ss
     JOIN session_entries se ON se.id = ss.entryId
     WHERE se.exerciseId = ? AND ss.deletedAt IS NULL AND se.deletedAt IS NULL`;
  const notToday = excludeSessionId !== null ? ' AND se.sessionId != ?' : '';
  const todayArgs = excludeSessionId !== null ? [excludeSessionId] : [];

  const last = await db.getFirstAsync<SetView>(
    `SELECT ss.id, ss.position, ss.weightKg, ss.reps, ss.rpe, ss.durationSec, ss.distanceM
     ${base} ${notToday} ORDER BY ss.createdAt DESC, ss.position DESC LIMIT 1`,
    [exerciseId, ...todayArgs],
  );

  let lastCombat: ExerciseStats['lastCombat'] = null;
  if (type === 'combate') {
    const block = await db.getFirstAsync<{ rounds: number; roundSec: number }>(
      `SELECT COUNT(*) AS rounds, COALESCE(MAX(ss.durationSec), 0) AS roundSec
       ${base} ${notToday} AND se.id = (
         SELECT se2.id FROM session_entries se2
         JOIN session_sets ss2 ON ss2.entryId = se2.id
         WHERE se2.exerciseId = ? AND se2.deletedAt IS NULL AND ss2.deletedAt IS NULL ${notToday}
         ORDER BY ss2.createdAt DESC LIMIT 1
       )
       GROUP BY se.id`,
      [exerciseId, ...todayArgs, exerciseId, ...todayArgs],
    );
    if (block && block.rounds > 0) lastCombat = block;
  }

  // Récord por materia: el tipo manda (pliego).
  let record: SetView | null = null;
  let recordRounds = 0;
  switch (type) {
    case 'fuerza':
    case 'calistenia':
      record = await db.getFirstAsync<SetView>(
        `SELECT ss.id, ss.position, ss.weightKg, ss.reps, ss.rpe, ss.durationSec, ss.distanceM
         ${base} AND ss.weightKg IS NOT NULL AND ss.reps IS NOT NULL AND ss.reps > 0
         ORDER BY ss.weightKg DESC, ss.reps DESC LIMIT 1`,
        exerciseId,
      );
      break;
    case 'cardio':
      record = await db.getFirstAsync<SetView>(
        `SELECT ss.id, ss.position, ss.weightKg, ss.reps, ss.rpe, ss.durationSec, ss.distanceM
         ${base} AND ss.distanceM IS NOT NULL AND ss.distanceM > 0
         ORDER BY ss.distanceM DESC LIMIT 1`,
        exerciseId,
      );
      break;
    case 'movilidad':
      record = await db.getFirstAsync<SetView>(
        `SELECT ss.id, ss.position, ss.weightKg, ss.reps, ss.rpe, ss.durationSec, ss.distanceM
         ${base} AND ss.durationSec IS NOT NULL
         ORDER BY ss.durationSec DESC LIMIT 1`,
        exerciseId,
      );
      break;
    case 'combate': {
      const best = await db.getFirstAsync<{ rounds: number }>(
        `SELECT COUNT(*) AS rounds ${base} GROUP BY se.id ORDER BY rounds DESC LIMIT 1`,
        exerciseId,
      );
      recordRounds = best?.rounds ?? 0;
      break;
    }
  }

  const volumeHistory = await db.getAllAsync<{ volume: number }>(
    `SELECT SUM(ss.weightKg * ss.reps) AS volume
     ${base} AND ss.weightKg IS NOT NULL AND ss.reps IS NOT NULL
     GROUP BY se.sessionId ORDER BY se.createdAt ASC`,
    exerciseId,
  );

  return {
    last: last ?? null,
    lastCombat,
    record: record ?? null,
    recordRounds,
    volumeHistory: volumeHistory.map((v) => Math.round(v.volume ?? 0)).slice(-8),
  };
}

/** Sesión terminada, para el detalle del historial. */
export async function getFinishedSession(db: SQLiteDatabase, id: string): Promise<SessionView | null> {
  const row = await db.getFirstAsync<{
    id: string; routineId: string | null; startedAt: number; endedAt: number | null;
    durationSec: number | null; notes: string | null; updatedAt: number; routineName: string | null;
  }>(
    `SELECT s.id, s.routineId, s.startedAt, s.endedAt, s.durationSec, s.notes, s.updatedAt, r.name AS routineName
     FROM sessions s LEFT JOIN routines r ON r.id = s.routineId
     WHERE s.id = ? AND s.endedAt IS NOT NULL AND s.deletedAt IS NULL`,
    id,
  );
  if (!row) return null;
  return loadSessionView(db, row, row.routineName);
}

/* ===== Sincronización (fase 7): la cola ES la base ===== */

/** Sesiones terminadas esperando su escritura a Firestore (cola de reintentos). */
export async function getUnsyncedSessions(
  db: SQLiteDatabase,
): Promise<{ id: string }[]> {
  return db.getAllAsync<{ id: string }>(
    `SELECT id FROM sessions
     WHERE endedAt IS NOT NULL AND deletedAt IS NULL AND syncedAt IS NULL
     ORDER BY startedAt ASC`,
  );
}

/** Sella una sesión como sincronizada (sin tocar updatedAt: el dato no cambió). */
export async function markSessionSynced(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(
    'UPDATE sessions SET syncedAt = ? WHERE id = ?',
    Date.now(), id,
  );
}

/** Lista de sesiones terminadas para el historial. */
export interface HistoryRow {
  id: string;
  startedAt: number;
  durationSec: number | null;
  notes: string | null;
  routineName: string | null;
  exerciseCount: number;
  setCount: number;
  volumeKg: number;
}

export async function getFinishedSessions(db: SQLiteDatabase): Promise<HistoryRow[]> {
  return db.getAllAsync<HistoryRow>(
    `SELECT s.id, s.startedAt, s.durationSec, s.notes, r.name AS routineName,
       (SELECT COUNT(*) FROM session_entries se
          WHERE se.sessionId = s.id AND se.deletedAt IS NULL) AS exerciseCount,
       (SELECT COUNT(*) FROM session_sets ss JOIN session_entries se ON se.id = ss.entryId
          WHERE se.sessionId = s.id AND se.deletedAt IS NULL AND ss.deletedAt IS NULL) AS setCount,
       (SELECT COALESCE(SUM(ss.weightKg * ss.reps), 0)
          FROM session_sets ss JOIN session_entries se ON se.id = ss.entryId
          WHERE se.sessionId = s.id AND se.deletedAt IS NULL
            AND ss.deletedAt IS NULL AND ss.weightKg IS NOT NULL AND ss.reps IS NOT NULL) AS volumeKg
     FROM sessions s LEFT JOIN routines r ON r.id = s.routineId
     WHERE s.endedAt IS NOT NULL AND s.deletedAt IS NULL
     ORDER BY s.startedAt DESC`,
  );
}

/** Una fila por serie registrada, con todo su contexto (exportación CSV). */
export interface ExportRow {
  startedAt: number;
  durationSec: number | null;
  sessionNotes: string | null;
  routineName: string | null;
  entryPosition: number;
  exerciseName: string;
  exerciseType: ExerciseType;
  equipment: string | null;
  entryNote: string | null;
  setPosition: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  setDurationSec: number | null;
  distanceM: number | null;
}

export async function getExportRows(db: SQLiteDatabase): Promise<ExportRow[]> {
  return db.getAllAsync<ExportRow>(
    `SELECT s.startedAt, s.durationSec, s.notes AS sessionNotes, r.name AS routineName,
            se.position AS entryPosition, e.name AS exerciseName, e.type AS exerciseType,
            e.equipment, se.note AS entryNote,
            ss.position AS setPosition, ss.weightKg, ss.reps, ss.rpe,
            ss.durationSec AS setDurationSec, ss.distanceM
     FROM sessions s
     LEFT JOIN routines r ON r.id = s.routineId
     JOIN session_entries se ON se.sessionId = s.id AND se.deletedAt IS NULL
     JOIN exercises e ON e.id = se.exerciseId
     JOIN session_sets ss ON ss.entryId = se.id AND ss.deletedAt IS NULL
     WHERE s.endedAt IS NOT NULL AND s.deletedAt IS NULL
     ORDER BY s.startedAt ASC, se.position, ss.position`,
  );
}
