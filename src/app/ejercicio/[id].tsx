import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { TypeChip } from '@/components/type-chip';
import { useLibraryStore } from '@/stores/library';
import type { ExerciseType } from '@/types';
import { colors } from '@/theme';

/** Qué se registra según el tipo (pliego) — el tipo decide, no la piel. */
const REGISTRO_POR_TIPO: Record<ExerciseType, string> = {
  fuerza: 'PESO · REPETICIONES · RPE (OPCIONAL)',
  calistenia: 'PESO · REPETICIONES · RPE (OPCIONAL)',
  cardio: 'DURACIÓN · DISTANCIA (OPC.) · RITMO',
  combate: 'RONDAS · DURACIÓN DE RONDA · DESCANSO',
  movilidad: 'DURACIÓN',
};

/** Detalle de un ejercicio de la biblioteca (fase 2: lectura; crear propios llega en la fase 3). */
export default function EjercicioDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const items = useLibraryStore((s) => s.items);

  useEffect(() => {
    void useLibraryStore.getState().init(db);
  }, [db]);

  const exercise = items.find((e) => e.id === id) ?? null;

  if (!exercise) {
    return (
      <View style={[styles.root, styles.missing]}>
        <DataText dim>Ejercicio no encontrado</DataText>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: exercise.name }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <PlateText size={20} tracking={0.6}>
            {exercise.name}
          </PlateText>
          <View style={styles.headChips}>
            <TypeChip type={exercise.type} />
            <DataText size={10} weight="semibold" tracking={1.4} dim style={styles.origin}>
              {exercise.origin === 'propio' ? 'PROPIO' : 'BIBLIOTECA'}
            </DataText>
          </View>
        </View>
        <View>
          <InfoRow label="Grupo muscular" value={exercise.muscleGroup ?? '—'} />
          <InfoRow label="Equipamiento" value={exercise.equipment ?? '—'} />
          {exercise.nameEn !== null ? (
            <InfoRow label="Alias en inglés" value={exercise.nameEn} />
          ) : null}
          <InfoRow label="Se registra" value={REGISTRO_POR_TIPO[exercise.type]} last />
        </View>
      </ScrollView>
    </View>
  );
}

function InfoRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[styles.infoRow, last && styles.infoRowLast]}>
      <Label size={9} tracking={1.62} style={styles.infoLabel}>
        {label}
      </Label>
      <DataText size={13} weight="semibold" style={styles.infoValue}>
        {value}
      </DataText>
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
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    gap: 10,
  },
  headChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  origin: {
    marginTop: 2,
  },
  infoRow: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
  },
  infoRowLast: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  infoLabel: {
    textTransform: 'uppercase',
  },
  infoValue: {
    flexShrink: 1,
    textAlign: 'right',
    textTransform: 'uppercase',
  },
});
