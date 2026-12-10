import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { ScreenRoot } from '@/components/screen-root';
import { getFinishedSessions, type HistoryRow } from '@/db/repo';
import { durationLabel, formatThousands } from '@/util/format';
import { formatDate } from '@/util/dates';
import { colors } from '@/theme';

/**
 * Historial (real desde la fase 4): cada sesión terminada vive en SQLite.
 * El CSV de exportación llega en la fase 5, como manda el pliego.
 */
export default function HistorialScreen() {
  const db = useSQLiteContext();
  const [rows, setRows] = useState<HistoryRow[] | null>(null);

  useEffect(() => {
    void getFinishedSessions(db).then(setRows);
  }, [db]);

  if (rows === null) return <ScreenRoot focus="REGISTRO" />;

  return (
    <ScreenRoot focus="REGISTRO" scroll={false}>
      <View style={styles.pageHead}>
        <PlateText size={22} tracking={0.66}>
          Historial
        </PlateText>
        <Label size={9} tracking={1.62} style={styles.pageCaption}>
          Cada sesión, en el archivo
        </Label>
      </View>
      {rows.length === 0 ? (
        <View style={styles.empty}>
          <PlateText size={20}>Sin sesiones todavía</PlateText>
          <DataText size={13} dim style={styles.emptyText}>
            Cuando termines un entrenamiento, queda aquí con todo lo registrado.
            Arranca el primero desde la pestaña Sesión.
          </DataText>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(s) => s.id}
          contentContainerStyle={styles.list}
          renderItem={({ item: s }) => {
            const parts = [
              s.durationSec !== null ? durationLabel(s.durationSec) : null,
              s.volumeKg > 0 ? `${formatThousands(s.volumeKg)} KG` : null,
              `${s.exerciseCount} ${s.exerciseCount === 1 ? 'EJERCICIO' : 'EJERCICIOS'}`,
              `${s.setCount} ${s.setCount === 1 ? 'SERIE' : 'SERIES'}`,
            ];
            const meta = parts.filter(Boolean).join(' · ');
            return (
              <Pressable
                onPress={() => router.push(`/sesion/${s.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`Abrir sesión del ${formatDate(s.startedAt)}`}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <View style={styles.rowHead}>
                  <PlateText size={16} style={styles.rowName}>
                    {s.routineName ?? 'Sesión suelta'}
                  </PlateText>
                  <DataText size={11} weight="semibold" tracking={1.2} dim>
                    {formatDate(s.startedAt)}
                  </DataText>
                </View>
                <DataText size={12} dim style={styles.rowMeta}>
                  {meta}
                </DataText>
              </Pressable>
            );
          }}
        />
      )}
    </ScreenRoot>
  );
}

const styles = StyleSheet.create({
  pageHead: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 6,
  },
  pageCaption: {
    marginTop: 2,
  },
  list: {
    paddingBottom: 24,
  },
  empty: {
    padding: 16,
    gap: 12,
  },
  emptyText: {
    lineHeight: 19,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowPressed: {
    backgroundColor: colors.panel,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowName: {
    flexShrink: 1,
  },
  rowMeta: {
    marginTop: 4,
    textTransform: 'uppercase',
  },
});
