import type { ExerciseType } from '@/types';


/** Objetivo de un ejercicio dentro de una rutina (routine_items). El tipo manda. */
export interface PlanTarget {
  type: ExerciseType;
  setsTarget: number | null;
  repsTarget: number | null;
  durationSecTarget: number | null;
  restSec: number;
}

/** Valores por defecto al añadir un ejercicio a una rutina, según su tipo. */
export function defaultTarget(type: ExerciseType): PlanTarget {
  switch (type) {
    case 'fuerza':
    case 'calistenia':
      return { type, setsTarget: 3, repsTarget: 8, durationSecTarget: null, restSec: 90 };
    case 'cardio':
      return { type, setsTarget: 1, repsTarget: null, durationSecTarget: 1800, restSec: 0 };
    case 'movilidad':
      return { type, setsTarget: 1, repsTarget: null, durationSecTarget: 45, restSec: 0 };
    case 'combate':
      return { type, setsTarget: 5, repsTarget: null, durationSecTarget: 180, restSec: 60 };
  }
}

function minFrom(sec: number | null): string {
  if (sec === null) return '—';
  if (sec % 60 === 0) return `${Math.round(sec / 60)} MIN`;
  return `${sec} S`;
}

/** El plan en la voz del mundo: «4 × 8 · DESCANSO 90 S». */
export function planText(t: PlanTarget): string {
  const sets = t.setsTarget ?? '—';
  switch (t.type) {
    case 'fuerza':
    case 'calistenia':
      return `${sets} × ${t.repsTarget ?? '—'} · DESCANSO ${t.restSec} S`;
    case 'cardio':
      return `DURACIÓN ${minFrom(t.durationSecTarget)}`;
    case 'movilidad':
      return `${sets} × ${minFrom(t.durationSecTarget)}`;
    case 'combate':
      return `${sets} RONDAS × ${minFrom(t.durationSecTarget)} · DESCANSO ${t.restSec} S`;
  }
}

/** Prellenado de la serie en curso (registro rápido). */
export function setLogHint(t: PlanTarget): string {
  switch (t.type) {
    case 'fuerza':
    case 'calistenia':
      return t.repsTarget !== null ? `× ${t.repsTarget}` : '—';
    case 'cardio':
    case 'movilidad':
    case 'combate':
      return minFrom(t.durationSecTarget);
  }
}

/** Segundos en la voz del mundo: «90 S», «2 MIN». */
export function fmtSec(sec: number): string {
  if (sec >= 60 && sec % 60 === 0) return `${sec / 60} MIN`;
  return `${sec} S`;
}

/** Qué se registra según el tipo (pliego) — el tipo decide, no la piel. */
export const REGISTRO_POR_TIPO: Record<ExerciseType, string> = {
  fuerza: 'PESO · REPETICIONES · RPE (OPCIONAL)',
  calistenia: 'PESO · REPETICIONES · RPE (OPCIONAL)',
  cardio: 'DURACIÓN · DISTANCIA (OPC.) · RITMO',
  combate: 'RONDAS · DURACIÓN DE RONDA · DESCANSO',
  movilidad: 'DURACIÓN',
};
