import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { ExercisePhoto } from '@/components/exercise-photo';
import { FacetRow } from '@/components/facet-row';
import { DataText, Label } from '@/components/data-text';
import { InputUnderline } from '@/components/input-underline';
import { PlateText } from '@/components/plate-text';
import { TypeChip } from '@/components/type-chip';
import { filterExercises, selectFacets, useLibraryStore } from '@/stores/library';
import { usePickerStore, type PickerDest } from '@/stores/picker';
import type { ExerciseRow, ExerciseType } from '@/types';
import { colors } from '@/theme';

/**
 * Selector de ejercicios: buscador y filtros propios (independientes de la
 * pestaña Biblioteca), tocar un ejercicio lo elige y vuelve. Sirve al editor
 * de rutina (dest=editor) y a la sesión activa (dest=session).
 */
export default function SelectorScreen() {
  const db = useSQLiteContext();
  const items = useLibraryStore((s) => s.items);
  const { dest } = useLocalSearchParams<{ dest?: PickerDest }>();
  const [query, setQuery] = useState('');
  const [type, setType] = useState<ExerciseType | null>(null);
  const [muscleGroup, setMuscleGroup] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);

  useEffect(() => {
    void useLibraryStore.getState().init(db);
  }, [db]);

  const facets = useMemo(() => selectFacets(items), [items]);
  const results = useMemo(
    () => filterExercises(items, { query, type, muscleGroup, equipment }),
    [items, query, type, muscleGroup, equipment],
  );

  const pick = (exercise: ExerciseRow) => {
    usePickerStore.getState().pick(exercise, dest === 'session' ? 'session' : 'editor');
    router.back();
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: 'Añadir ejercicio' }} />
      <View style={styles.searchRow}>
        <InputUnderline
          placeholder="Buscar en la biblioteca…"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          accessibilityLabel="Buscar ejercicio"
          style={styles.search}
        />
      </View>
      <FlatList
        data={results}
        keyExtractor={(e) => e.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <FacetRow
              label="Tipo"
              values={facets.types}
              active={type}
              onPick={(v) => setType(v as ExerciseType | null)}
            />
            <FacetRow
              label="Grupo muscular"
              values={facets.muscleGroups}
              active={muscleGroup}
              onPick={setMuscleGroup}
            />
            <FacetRow
              label="Equipamiento"
              values={facets.equipment}
              active={equipment}
              onPick={setEquipment}
            />
            <Label size={9} tracking={1.62} style={styles.count}>
              {`${results.length} ${results.length === 1 ? 'EJERCICIO' : 'EJERCICIOS'}`}
            </Label>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <PlateText size={18}>Sin resultados</PlateText>
            <DataText size={13} dim style={styles.emptyText}>
              Ningún ejercicio coincide con la búsqueda y los filtros.
            </DataText>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => pick(item)}
            accessibilityRole="button"
            accessibilityLabel={`Añadir ${item.name}`}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          >
            <ExercisePhoto id={item.id} name={item.name} size={56} />
            <View style={styles.rowBody}>
              <View style={styles.rowHead}>
                <PlateText size={16} numberOfLines={1} style={styles.rowName}>
                  {item.name}
                </PlateText>
                <TypeChip type={item.type} />
              </View>
              <DataText size={11} weight="semibold" tracking={1.2} dim style={styles.rowMeta}>
                {[item.muscleGroup, item.equipment].filter(Boolean).join(' · ') || '—'}
              </DataText>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  searchRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  search: {
    marginBottom: 4,
  },
  content: {
    paddingBottom: 24,
  },
  count: {
    paddingHorizontal: 16,
    marginTop: 14,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowPressed: {
    backgroundColor: colors.panel,
  },
  rowBody: {
    flex: 1,
    flexShrink: 1,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowName: {
    flexShrink: 1,
  },
  rowMeta: {
    marginTop: 5,
    textTransform: 'uppercase',
  },
  empty: {
    padding: 16,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  emptyText: {
    lineHeight: 19,
  },
});
