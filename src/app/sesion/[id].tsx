import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { DataCells } from '@/components/data-cells';
import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { TypeChip } from '@/components/type-chip';
import { formatThousands, sampleSessions } from '@/data/sample';
import { colors } from '@/theme';

/** Detalle de una sesión terminada del historial (fase 1: lectura de muestra). */
export default function SesionDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = sampleSessions.find((s) => s.id === id) ?? null;

  if (!session) {
    return (
      <View style={[styles.root, styles.missing]}>
        <DataText dim>Sesión no encontrada</DataText>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: session.date }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <PlateText size={20} tracking={0.6}>
            {session.routineName}
          </PlateText>
          <DataText size={11} weight="semibold" tracking={1.4} dim style={styles.headMeta}>
            {`${session.exercises.length} EJERCICIOS`}
          </DataText>
        </View>
        <View style={styles.dataWrap}>
          <DataCells
            left={{ label: 'DURACIÓN', value: `${session.durationMin} MIN` }}
            right={{
              label: 'VOLUMEN',
              value: session.volumeKg === null ? '—' : `${formatThousands(session.volumeKg)} KG`,
            }}
          />
        </View>
        <View style={styles.list}>
          {session.exercises.map((e, i) => {
            const last = i === session.exercises.length - 1;
            return (
              <View key={`${e.name}-${i}`} style={[styles.row, last && styles.rowLast]}>
                <View style={styles.rowHead}>
                  <PlateText size={15} style={styles.rowName}>
                    {e.name}
                  </PlateText>
                  <TypeChip type={e.type} />
                </View>
                <View style={styles.logs}>
                  {e.logs.map((l, j) => (
                    <DataText key={j} size={13} style={styles.log}>
                      {l}
                    </DataText>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
        {session.note ? (
          <View style={styles.note}>
            <Label size={9} tracking={1.62}>
              Notas
            </Label>
            <DataText size={13} dim style={styles.noteText}>
              {session.note}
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
  note: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 6,
  },
  noteText: {
    lineHeight: 19,
  },
});
