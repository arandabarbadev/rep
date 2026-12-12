import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getExportRows } from '@/db/repo';
import { fmtNum } from '@/util/format';

/**
 * Exportación del historial a CSV (pliego: «exportar historial a CSV»).
 * Formato pensado para Excel en español: separador ';' (la coma es de los
 * decimales), coma decimal en los números y BOM UTF-8 para que Excel detecte
 * la codificación sin importar asistente. Una fila por serie registrada.
 */
const SEP = ';';
const BOM = '﻿';

function esc(v: string): string {
  if (v.includes(SEP) || v.includes('"') || v.includes('\n')) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}

/** Enteros sin formato («8», no «8,0»). */
function int(v: number | null): string {
  return v !== null && v !== undefined ? String(v) : '';
}

/** Decimales con coma española (62,5) usando el fmtNum del mundo. */
function dec(v: number | null, decimals = 1): string {
  return v !== null && v !== undefined ? fmtNum(v, decimals) : '';
}

function fmtDateTime(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const HEADER = [
  'fecha',
  'rutina',
  'ejercicio',
  'tipo',
  'equipamiento',
  'serie',
  'peso_kg',
  'repeticiones',
  'rpe',
  'duracion_s',
  'distancia_km',
  'duracion_sesion_min',
  'nota_ejercicio',
  'notas_sesion',
].join(SEP);

/** Exporta el historial completo y abre la hoja de compartir.
 *  Devuelve el número de series exportadas (0 = historial vacío, no comparte). */
export async function exportHistoryCsv(db: SQLiteDatabase): Promise<number> {
  const rows = await getExportRows(db);
  if (rows.length === 0) return 0;

  const lines = [HEADER];
  for (const r of rows) {
    lines.push(
      [
        fmtDateTime(r.startedAt),
        r.routineName ?? 'Sesión suelta',
        r.exerciseName,
        r.exerciseType,
        r.equipment ?? '',
        int(r.setPosition + 1),
        dec(r.weightKg, 1),
        int(r.reps),
        dec(r.rpe, 1),
        int(r.setDurationSec),
        r.distanceM !== null ? fmtNum(r.distanceM / 1000, 2) : '',
        r.durationSec !== null ? String(Math.round(r.durationSec / 60)) : '',
        r.entryNote ?? '',
        r.sessionNotes ?? '',
      ]
        .map(esc)
        .join(SEP),
    );
  }

  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const file = new File(Paths.cache, `rep-historial-${stamp}.csv`);
  file.write(BOM + lines.join('\n'));

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('sharing-unavailable');
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Historial de entrenamientos',
  });
  return rows.length;
}
