import { StyleSheet, View } from 'react-native';

import { DataText, Label } from '@/components/data-text';
import { colors } from '@/theme';

export interface DataCell {
  label: string;
  value: string;
  /** Color del valor cuando el dato lo pide (récord en rojo de trabajo). */
  accent?: string;
}

interface Props {
  left: DataCell;
  right: DataCell;
}

/**
 * Dos celdas de dato a escala IDÉNTICA, separadas por un hairline central:
 * la comparación (última sesión / récord) nunca tiene favoritos.
 */
export function DataCells({ left, right }: Props) {
  return (
    <View style={styles.row}>
      <Cell cell={left} />
      <Cell cell={right} divider />
    </View>
  );
}

function Cell({ cell, divider }: { cell: DataCell; divider?: boolean }) {
  return (
    <View style={[styles.cell, divider && styles.divider]}>
      <Label size={9} tracking={1.62}>
        {cell.label}
      </Label>
      <DataText size={15} weight="bold" tracking={0.3} color={cell.accent} style={styles.value}>
        {cell.value}
      </DataText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    paddingVertical: 10,
  },
  divider: {
    borderLeftWidth: 1,
    borderLeftColor: colors.hairline,
  },
  value: {
    marginTop: 4,
  },
});
