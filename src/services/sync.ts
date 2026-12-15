import type { SQLiteDatabase } from 'expo-sqlite';
import { doc, runTransaction } from 'firebase/firestore';

import {
  getFinishedSession,
  getUnsyncedSessions,
  markSessionSynced,
  type SessionView,
} from '@/db/repo';
import { getFirebase } from '@/services/firebase';

/** El documento de UNA sesión terminada: todo anidado, UNA escritura (pliego). */
function sessionPayload(s: SessionView) {
  return {
    id: s.id,
    routineId: s.routineId,
    routineName: s.routineName,
    startedAt: s.startedAt,
    endedAt: s.endedAt,
    durationSec: s.durationSec,
    notes: s.notes,
    updatedAt: s.updatedAt,
    entries: s.entries.map((e) => ({
      id: e.id,
      exerciseId: e.exerciseId,
      name: e.name,
      type: e.type,
      position: e.position,
      setsTarget: e.setsTarget,
      repsTarget: e.repsTarget,
      durationSecTarget: e.durationSecTarget,
      restSec: e.restSec,
      note: e.note,
      sets: e.sets.map((st) => ({
        id: st.id,
        position: st.position,
        weightKg: st.weightKg,
        reps: st.reps,
        rpe: st.rpe,
        durationSec: st.durationSec,
        distanceM: st.distanceM,
      })),
    })),
  };
}

let syncing = false;

/**
 * Cola de sincronización = la propia base: sesiones terminadas con syncedAt a
 * NULL. Reintentos: al iniciar sesión, al terminar un entrenamiento y al
 * volver del segundo plano; sin red se quedan en cola sin perderse jamás.
 * La UI JAMÁS espera esto (pliego: nunca bloquear por Firebase).
 * Conflictos: gana el updatedAt más reciente (pliego).
 */
export async function syncPendingSessions(db: SQLiteDatabase): Promise<void> {
  const { auth, firestore } = getFirebase();
  const uid = auth?.currentUser?.uid;
  if (!auth || !firestore || !uid || syncing) return;
  syncing = true;
  try {
    const queue = await getUnsyncedSessions(db);
    for (const item of queue) {
      const session = await getFinishedSession(db, item.id);
      if (!session) {
        // Descartada antes de sincronizar: fuera de la cola.
        await markSessionSynced(db, item.id);
        continue;
      }
      const payload = sessionPayload(session);
      try {
        await runTransaction(firestore, async (tx) => {
          const ref = doc(firestore, 'users', uid, 'sessions', session.id);
          const snap = await tx.get(ref);
          const remote = snap.data();
          // Gana el updatedAt más reciente: no pisamos una copia más nueva.
          if (
            remote &&
            typeof remote.updatedAt === 'number' &&
            remote.updatedAt > payload.updatedAt
          ) {
            return;
          }
          tx.set(ref, payload);
        });
        await markSessionSynced(db, session.id);
      } catch {
        // Sin red o Firestore ocupado: queda en la cola para el próximo reintento.
        break;
      }
    }
  } finally {
    syncing = false;
  }
}
