import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { DataText } from '@/components/data-text';
import { colors } from '@/theme';

export interface StripItem {
  id: string;
  shortName: string;
  done: boolean;
  /** Avance de series del ejercicio activo: «2/4». */
  progress?: string;
}

interface Props {
  items: StripItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/** Tira compacta de la rutina: salta a cualquier ejercicio sin salir del directo. */
export function ExerciseStrip({ items, activeId, onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.track}
    >
      {items.map((it, i) => {
        const active = it.id === activeId;
        return (
          <Pressable
            key={it.id}
            onPress={() => onSelect(it.id)}
            accessibilityRole="button"
            accessibilityLabel={`Ejercicio ${i + 1}: ${it.shortName}`}
            style={[styles.chip, active && styles.active]}
          >
            <DataText
              size={10}
              weight="semibold"
              tracking={1.2}
              color={active ? colors.ink : colors.inkDim}
              style={styles.label}
            >
              {`${it.done ? '✓ ' : ''}${i + 1} ${it.shortName}${it.progress ? ` · ${it.progress}` : ''}`}
            </DataText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: 3,
    paddingHorizontal: 10,
    height: 44,
    justifyContent: 'center',
  },
  active: {
    borderColor: colors.ink,
  },
  label: {
    textTransform: 'uppercase',
  },
});
