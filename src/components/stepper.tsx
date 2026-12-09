import { StyleSheet, View } from 'react-native';

import { GhostButton } from '@/components/buttons';
import { DataText, Label } from '@/components/data-text';
import { colors } from '@/theme';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Cómo se pinta el valor («90 S», «8», «30 MIN»…). */
  format?: (value: number) => string;
}

/**
 * Stepper ± del mundo: sin teclado, dos fantasmas hairline y la cifra en mono
 * al medio. El registro rápido es tocar, no teclear (pliego).
 */
export function Stepper({ label, value, min, max, step, onChange, format }: Props) {
  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));
  return (
    <View style={styles.row}>
      <Label size={9} tracking={1.62} style={styles.label}>
        {label}
      </Label>
      <View style={styles.ctrl}>
        <GhostButton
          label="−"
          onPress={dec}
          disabled={value <= min}
          style={styles.btn}
          accessibilityHint={`Restar ${step}`}
        />
        <DataText size={15} weight="bold" style={styles.value}>
          {format ? format(value) : value}
        </DataText>
        <GhostButton
          label="+"
          onPress={inc}
          disabled={value >= max}
          style={styles.btn}
          accessibilityHint={`Sumar ${step}`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    flexShrink: 1,
  },
  ctrl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  btn: {
    width: 48,
    height: 48,
    paddingHorizontal: 0,
  },
  value: {
    minWidth: 64,
    textAlign: 'center',
  },
});
