import { StyleSheet, View } from 'react-native';

import { Label } from '@/components/data-text';
import { colors } from '@/theme';

interface Props {
  /** Una altura por sesión pasada; la última es la más reciente. */
  heights: number[];
  label: string;
}

/** El historial como código de barras: una barra hairline por sesión, la última en tinta. */
export function BarcodeHistory({ heights, label }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.bars}>
        {heights.map((h, i) => (
          <View
            key={i}
            style={[styles.bar, { height: h }, i === heights.length - 1 && styles.latest]}
          />
        ))}
      </View>
      <Label size={9} tracking={1.6} style={styles.lbl}>
        {label}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
    height: 20,
  },
  bar: {
    width: 4,
    backgroundColor: colors.inkDim,
    borderRadius: 1,
  },
  latest: {
    backgroundColor: colors.ink,
  },
  lbl: {
    marginBottom: 1,
  },
});
