import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { GhostButton, PrimaryAction } from '@/components/buttons';
import { DataText } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { TypeChip } from '@/components/type-chip';
import { duplicateRoutine, getRoutineDetail, softDeleteRoutine, type RoutineDetailView } from '@/db/repo';
import { useRoutinesStore } from '@/stores/routines';
import { planText } from '@/util/plan';
import { colors } from '@/theme';

/** Detalle de una rutina real: el plan en orden, con su objetivo por ejercicio. */
export default function RutinaDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const version = useRoutinesStore((s) => s.version);
  const refresh = useRoutinesStore((s) => s.refresh);
  const [detail, setDetail] = useState<RoutineDetailView | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setDetail(await getRoutineDetail(db, id));
  }, [db, id]);

  useEffect(() => {
    void load();
  }, [load, version]);

  if (!detail) {
    return (
      <View style={[styles.root, styles.missing]}>
        <DataText dim>Rutina no encontrada</DataText>
      </View>
    );
  }

  const askDelete = () => {
    Alert.alert('Borrar rutina', `«${detail!.name}» se borrará. No se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () =>
          void softDeleteRoutine(db, detail!.id).then(() => {
            void refresh(db);
            router.back();
          }),
      },
    ]);
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: detail.name }} />
      <View style={styles.meta}>
        <DataText size={11} weight="semibold" tracking={1.4} dim style={styles.metaText}>
          {`${detail.items.length} ${detail.items.length === 1 ? 'EJERCICIO' : 'EJERCICIOS'}`}
        </DataText>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.list}>
          {detail.items.map((it, i) => {
            const last = i === detail.items.length - 1;
            return (
              <View key={it.id} style={[styles.row, last && styles.rowLast]}>
                <View style={styles.rowHead}>
                  {/* El orden es información: la rutina se ejecuta de arriba a abajo. */}
                  <DataText size={12} weight="semibold" dim>
                    {String(i + 1).padStart(2, '0')}
                  </DataText>
                  <PlateText size={16} style={styles.rowName}>
                    {it.exerciseName}
                  </PlateText>
                  <TypeChip type={it.exerciseType} />
                </View>
                <DataText size={12} dim style={styles.plan}>
                  {planText(it)}
                </DataText>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        <PrimaryAction
          label="EDITAR"
          onPress={() => router.push({ pathname: '/rutina/editar', params: { id: detail.id } })}
        />
        <View style={styles.secondaryRow}>
          <GhostButton
            label="DUPLICAR"
            onPress={() => void duplicateRoutine(db, detail.id).then(() => {
              void refresh(db);
              router.back();
            })}
            style={styles.secondaryBtn}
          />
          <GhostButton label="BORRAR" onPress={askDelete} style={styles.secondaryBtn} />
        </View>
      </View>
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
  meta: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  metaText: {
    textTransform: 'uppercase',
  },
  scrollContent: {
    paddingBottom: 16,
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
  actions: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    padding: 16,
    gap: 10,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
  },
});
