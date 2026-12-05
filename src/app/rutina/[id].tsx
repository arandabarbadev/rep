import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { DataText } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { TypeChip } from '@/components/type-chip';
import { sampleRoutines } from '@/data/sample';
import { colors } from '@/theme';

/** Detalle de rutina (fase 1: lectura de muestra; editar/duplicar/borrar llegan en la fase 3). */
export default function RutinaDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const routine = sampleRoutines.find((r) => r.id === id) ?? null;

  if (!routine) {
    return (
      <View style={[styles.root, styles.missing]}>
        <DataText dim>Rutina no encontrada</DataText>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: routine.name }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.meta}>
          <DataText size={11} weight="semibold" tracking={1.4} dim style={styles.metaText}>
            {`${routine.exercises.length} EJERCICIOS · ${routine.lastUsed}`}
          </DataText>
        </View>
        <View style={styles.list}>
          {routine.exercises.map((e, i) => {
            const last = i === routine.exercises.length - 1;
            return (
              <View key={e.id} style={[styles.row, last && styles.rowLast]}>
                <View style={styles.rowHead}>
                  {/* El orden es información: la rutina se ejecuta de arriba a abajo. */}
                  <DataText size={12} weight="semibold" dim>
                    {String(i + 1).padStart(2, '0')}
                  </DataText>
                  <PlateText size={16} style={styles.rowName}>
                    {e.name}
                  </PlateText>
                  <TypeChip type={e.type} />
                </View>
                <DataText size={12} dim style={styles.plan}>
                  {e.plan}
                </DataText>
              </View>
            );
          })}
        </View>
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
  meta: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  metaText: {
    textTransform: 'uppercase',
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
  plan: {
    marginTop: 6,
    textTransform: 'uppercase',
  },
});
