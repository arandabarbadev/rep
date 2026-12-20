import { useEffect, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { PrimaryAction } from '@/components/buttons';
import { ExercisePhoto } from '@/components/exercise-photo';
import { FacetRow } from '@/components/facet-row';
import { DataText, Label } from '@/components/data-text';
import { InputUnderline } from '@/components/input-underline';
import { PlateText } from '@/components/plate-text';
import { ScreenRoot } from '@/components/screen-root';
import { TypeChip } from '@/components/type-chip';
import { selectFacets, useLibraryStore } from '@/stores/library';
import type { ExerciseRow } from '@/types';
import { colors } from '@/theme';

/**
 * Biblioteca: 882 ejercicios de free-exercise-db (traducidos, alias inglés de
 * búsqueda) + las listas propias de combate y cardio + los ejercicios del
 * usuario. Buscador fijado sobre la lista; filtros que se conservan al cambiar
 * de pestaña; aquí nacen los ejercicios propios (pliego, fase 3).
 */
export default function BibliotecaScreen() {
  const db = useSQLiteContext();
  const items = useLibraryStore((s) => s.items);
  const results = useLibraryStore((s) => s.results);
  const filters = useLibraryStore((s) => s.filters);
  const setFilters = useLibraryStore((s) => s.setFilters);

  useEffect(() => {
    void useLibraryStore.getState().init(db);
  }, [db]);

  const facets = useMemo(() => selectFacets(items), [items]);
  const hasActive =
    filters.query !== '' ||
    filters.type !== null ||
    filters.muscleGroup !== null ||
    filters.equipment !== null;
  const caption = hasActive
    ? `${results.length} DE ${items.length} EJERCICIOS`
    : `${items.length} EJERCICIOS · BUSCA EN ESPAÑOL O INGLÉS`;

  const clearAll = () =>
    setFilters({ query: '', type: null, muscleGroup: null, equipment: null });

  return (
    <ScreenRoot
      focus="BIBLIOTECA"
      scroll={false}
      bottomBar={
        <PrimaryAction label="+ EJERCICIO PROPIO" onPress={() => router.push('/crear-ejercicio')} />
      }
    >
      <View style={styles.pageHead}>
        <PlateText size={22} tracking={0.66}>
          Biblioteca
        </PlateText>
        <Label size={9} tracking={1.62} style={styles.pageCaption}>
          {caption}
        </Label>
      </View>
      <View style={styles.searchRow}>
        <InputUnderline
          placeholder="Buscar ejercicio…"
          value={filters.query}
          onChangeText={(query) => setFilters({ query })}
          returnKeyType="search"
          accessibilityLabel="Buscar ejercicio"
          style={styles.search}
        />
        {hasActive ? (
          <Pressable
            onPress={clearAll}
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda y filtros"
            style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
          >
            <DataText size={11} weight="semibold" tracking={1.2}>
              LIMPIAR
            </DataText>
          </Pressable>
        ) : null}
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
              active={filters.type}
              onPick={(v) => setFilters({ type: v as typeof filters.type })}
            />
            <FacetRow
              label="Grupo muscular"
              values={facets.muscleGroups}
              active={filters.muscleGroup}
              onPick={(v) => setFilters({ muscleGroup: v })}
            />
            <FacetRow
              label="Equipamiento"
              values={facets.equipment}
              active={filters.equipment}
              onPick={(v) => setFilters({ equipment: v })}
            />
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <PlateText size={18}>Sin resultados</PlateText>
            <DataText size={13} dim style={styles.emptyText}>
              Ningún ejercicio coincide. Toca LIMPIAR, junto al buscador, para volver a ver la biblioteca entera.
            </DataText>
          </View>
        }
        renderItem={({ item }) => <ExerciseResultRow item={item} />}
      />
    </ScreenRoot>
  );
}

function ExerciseResultRow({ item }: { item: ExerciseRow }) {
  const meta = [item.muscleGroup, item.equipment].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => router.push(`/ejercicio/${item.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${item.name}`}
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
          {meta || '—'}
        </DataText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 24,
  },
  pageHead: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 6,
  },
  pageCaption: {
    marginTop: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  search: {
    flex: 1,
  },
  clearBtn: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  pressed: {
    opacity: 0.7,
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
