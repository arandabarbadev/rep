import type { ExerciseType, Units } from '@/types';
import { fmtSec } from '@/util/plan';

const LB_PER_KG = 2.20462;

/** Número con coma decimal española y ceros finales recortados: 62.5 → «62,5». */
export function fmtNum(n: number, decimals = 1): string {
  const fixed = n.toFixed(decimals).replace(/\.?0+$/, '');
  return fixed.replace('.', ',');
}

/** Peso almacenado en KG, mostrado en la unidad del usuario: «62,5 KG» / «137,5 LB». */
export function weightLabel(kg: number, units: Units): string {
  const v = units === 'lb' ? kg * LB_PER_KG : kg;
  return `${fmtNum(v, 1)} ${units.toUpperCase()}`;
}

/** Paso del stepper de peso según unidades: 2,5 kg / 5 lb. */
export function weightStep(units: Units): number {
  return units === 'lb' ? 5 / LB_PER_KG : 2.5;
}

/** Convierte lo tecleado en el teclado (unidad del usuario) a KG de almacenamiento. */
export function displayToKg(v: number, units: Units): number {
  return units === 'lb' ? v / LB_PER_KG : v;
}

/** Distancia en metros → «5,4 KM». */
export function distanceLabel(m: number): string {
  return `${fmtNum(m / 1000, 2)} KM`;
}

/** Ritmo calculado (pliego, cardio): «5:12 /KM». null si no hay distancia. */
export function paceLabel(durationSec: number, distanceM: number): string | null {
  if (distanceM <= 0 || durationSec <= 0) return null;
  const secPerKm = durationSec / (distanceM / 1000);
  const mm = Math.floor(secPerKm / 60);
  const ss = Math.round(secPerKm % 60);
  const total = mm * 60 + ss;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} /KM`;
}

export interface SetValues {
  weightKg?: number | null;
  reps?: number | null;
  rpe?: number | null;
  durationSec?: number | null;
  distanceM?: number | null;
}

/** El texto de una serie según el tipo (el tipo manda, pliego). */
export function setLogText(set: SetValues, type: ExerciseType, units: Units): string {
  const weightKg = set.weightKg ?? null;
  const reps = set.reps ?? 0;
  const rpe = set.rpe ?? 0;
  const durationSec = set.durationSec ?? 0;
  const distanceM = set.distanceM ?? null;
  switch (type) {
    case 'fuerza':
    case 'calistenia': {
      const rpeText = rpe > 0 ? ` · RPE ${fmtNum(rpe, 1)}` : '';
      if (weightKg !== null && weightKg > 0) {
        return `${weightLabel(weightKg, units)} × ${reps}${rpeText}`;
      }
      return `× ${reps}${rpeText}`; // peso corporal
    }
    case 'cardio': {
      const dur = fmtSec(durationSec);
      if (distanceM !== null && distanceM > 0) {
        return `${dur} · ${distanceLabel(distanceM)}`;
      }
      return dur;
    }
    case 'combate':
    case 'movilidad':
      return fmtSec(durationSec);
  }
}

/** mm:ss de reloj: 95 → «01:35». */
export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** «23 MIN» para la duración de una sesión. */
export function durationLabel(sec: number): string {
  const min = Math.round(sec / 60);
  return `${min} MIN`;
}

/** Millares a la española: 4240 → «4.240». Sin Intl, sin sorpresas de Hermes. */
export function formatThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
