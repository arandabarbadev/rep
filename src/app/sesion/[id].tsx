import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { DataCells } from '@/components/data-cells';
import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { TypeChip } from '@/components/type-chip';
import { getFinishedSession, type SessionView } from '@/db/repo';
import { durationLabel, formatThousands, setLogText } from '@/util/format';
import { formatDate } from '@/util/dates';
import { useSettingsStore } from '@/stores/settings';
import { colors } from '@/theme';

/** Detalle de una sesión terminada del historial (real, fase 4). */
export default function SesionDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const units = useSettingsStore((s) => s.units);
  const [session, setSession] = useState<SessionView | null | undefined>(undefined);

  useEffect(() => {
    void getFinishedSession(db, id).then(setSession);
  }, [db, id]);

  if (session === undefined) return <View style={[styles.root, styles.missing]} />;
  if (session === null) {
    return (
      <View style={[styles.root, styles.missing]}>
        <DataText dim>Sesión no encontrada</DataText>
      </View>
    );
  }

  const volumeKg = session.entries.reduce(
    (acc, e) =>
      acc +
      e.sets.reduce((a, s) => a + (s.weightKg !== null && s.reps !== null ? s.weightKg * s.reps : 0), 0),
    0,
  );
  const setCount = session.entries.reduce((acc, e) => acc + e.sets.length, 0);

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: formatDate(session.startedAt) }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <PlateText size={20} tracking={0.6}>
            {session.routineName ?? 'Sesión suelta'}
          </PlateText>
          <DataText size={11} weight="semibold" tracking={1.4} dim style={styles.headMeta}>
            {`${session.entries.length} ${session.entries.length === 1 ? 'EJERCICIO' : 'EJERCICIOS'} · ${setCount} ${setCount === 1 ? 'SERIE' : 'SERIES'}`}
          </DataText>
        </View>
        <View style={styles.dataWrap}>
          <DataCells
            left={{
              label: 'DURACIÓN',
              value: session.durationSec !== null ? durationLabel(session.durationSec) : '—',
            }}
            right={{
              label: 'VOLUMEN',
              value: volumeKg > 0 ? `${formatThousands(Math.round(volumeKg))} KG` : '—',
            }}
          />
        </View>
        <View style={styles.list}>
          {session.entries.map((e, i) => {
            const last = i === session.entries.length - 1;
            return (
              <View key={e.id} style={[styles.row, last && styles.rowLast]}>
                <View style={styles.rowHead}>
                  <PlateText size={15} style={styles.rowName}>
                    {e.name}
                  </PlateText>
                  <TypeChip type={e.type} />
                </View>
                <View style={styles.logs}>
                  {e.sets.map((s) => (
                    <DataText key={s.id} size={13} style={styles.log}>
                      {setLogText(s, e.type, units)}
                    </DataText>
                  ))}
                </View>
                {e.note ? (
                  <DataText size={12} dim style={styles.entryNote}>
                    {`NOTA · ${e.note}`}
                  </DataText>
                ) : null}
              </View>
            );
          })}
        </View>
        {session.notes ? (
          <View style={styles.note}>
            <Label size={9} tracking={1.62}>
              Notas
            </Label>
            <DataText size={13} dim style={styles.noteText}>
              {session.notes}
            </DataText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  missing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingBottom: 24,
  },
  head: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  headMeta: {
    textTransform: 'uppercase',
  },
  dataWrap: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    paddingHorizontal: 16,
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowLast: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowName: {
    flex: 1,
    flexShrink: 1,
  },
  logs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  log: {
    textTransform: 'uppercase',
  },
  entryNote: {
    marginTop: 6,
    lineHeight: 17,
  },
  note: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 6,
  },
  noteText: {
    lineHeight: 19,
  },
});
