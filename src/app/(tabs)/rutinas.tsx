import { useEffect } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { PrimaryAction } from '@/components/buttons';
import { ScreenRoot } from '@/components/screen-root';
import { duplicateRoutine, softDeleteRoutine } from '@/db/repo';
import { useRoutinesStore } from '@/stores/routines';
import { colors } from '@/theme';

/** Rutinas reales (fase 3): crear, editar, duplicar y borrar (lógico). */
export default function RutinasScreen() {
  const db = useSQLiteContext();
  const list = useRoutinesStore((s) => s.list);
  const refresh = useRoutinesStore((s) => s.refresh);

  useEffect(() => {
    void refresh(db);
  }, [db, refresh]);

  const askDelete = (id: string, name: string) => {
    Alert.alert('Borrar rutina', `«${name}» se borrará. No se puede deshacer.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => void softDeleteRoutine(db, id).then(() => refresh(db)),
      },
    ]);
  };

  const rowActions = (id: string, name: string) => {
    Alert.alert(name, undefined, [
      {
        text: 'Duplicar',
        onPress: () => void duplicateRoutine(db, id).then(() => refresh(db)),
      },
      { text: 'Borrar…', style: 'destructive', onPress: () => askDelete(id, name) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <ScreenRoot
      focus="PLANES"
      bottomBar={
        <PrimaryAction label="NUEVA RUTINA" onPress={() => router.push('/rutina/editar')} />
      }
    >
      <View style={styles.pageHead}>
        <PlateText size={22} tracking={0.66}>
          Rutinas
        </PlateText>
        <Label size={9} tracking={1.62} style={styles.pageCaption}>
          Tus planes de entrenamiento
        </Label>
      </View>
      {list.length === 0 ? (
        <View style={styles.empty}>
          <PlateText size={20}>Sin rutinas aún</PlateText>
          <DataText size={13} dim style={styles.emptyText}>
            Crea la primera: ponle nombre, elige ejercicios de la biblioteca y fija su
            objetivo. Con una basta para empezar a entrenar.
          </DataText>
        </View>
      ) : (
        <View style={styles.list}>
          {list.map((r, i) => {
            const last = i === list.length - 1;
            return (
              <Pressable
                key={r.id}
                onPress={() => router.push(`/rutina/${r.id}`)}
                onLongPress={() => rowActions(r.id, r.name)}
                accessibilityRole="button"
                accessibilityLabel={`Abrir ${r.name}. Mantén pulsado para duplicar o borrar.`}
                style={[styles.row, last && styles.rowLast]}
              >
                <PlateText size={18} style={styles.rowName}>
                  {r.name}
                </PlateText>
                <DataText size={11} weight="semibold" tracking={1.2} dim style={styles.rowMeta}>
                  {`${r.exerciseCount} ${r.exerciseCount === 1 ? 'EJERCICIO' : 'EJERCICIOS'}`}
                </DataText>
              </Pressable>
            );
          })}
        </View>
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
  empty: {
    padding: 16,
    gap: 10,
  },
  emptyText: {
    lineHeight: 19,
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    minHeight: 64,
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rowLast: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  rowName: {
    flexShrink: 1,
  },
  rowMeta: {
    textTransform: 'uppercase',
  },
});
