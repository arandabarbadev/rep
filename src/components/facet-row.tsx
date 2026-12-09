import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DataText, Label } from '@/components/data-text';
import { colors } from '@/theme';

interface Props {
  label: string;
  values: string[];
  active: string | null;
  onPick: (value: string | null) => void;
}

/** Fila de filtros: una faceta horizontal; tocar el activo lo limpia. */
export function FacetRow({ label, values, active, onPick }: Props) {
  if (values.length === 0) return null;
  return (
    <View style={styles.facet}>
      <Label size={9} tracking={1.62} style={styles.facetLabel}>
        {label}
      </Label>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.facetTrack}
      >
        {values.map((v) => {
          const on = v === active;
          return (
            <Pressable
              key={v}
              onPress={() => onPick(on ? null : v)}
              accessibilityRole="button"
              accessibilityLabel={on ? `Quitar filtro ${v}` : `Filtrar por ${v}`}
              style={[styles.chip, on && styles.chipOn]}
            >
              <DataText
                size={10}
                weight="semibold"
                tracking={0.8}
                color={on ? colors.ink : colors.inkDim}
                style={styles.chipText}
              >
                {v}
              </DataText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  facet: {
    marginTop: 12,
  },
  facetLabel: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  facetTrack: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: 3,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  chipOn: {
    borderColor: colors.ink,
  },
  chipText: {
    textTransform: 'uppercase',
  },
});
