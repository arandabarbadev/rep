import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { DataText } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { colors } from '@/theme';

interface PrimaryActionProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle | ViewStyle[];
}

/**
 * EL plato blanco: el único bloque pleno de la pantalla, siempre la acción siguiente.
 * Su rareza es el punto (EMPEZAR, MARCAR SERIE, SIGUIENTE SERIE).
 */
export function PrimaryAction({ label, onPress, disabled, style }: PrimaryActionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.primary,
        pressed && !disabled && styles.pressed,
        disabled && styles.off,
        style,
      ]}
    >
      <PlateText size={15} tracking={1.8} color={colors.plateInk}>
        {label}
      </PlateText>
    </Pressable>
  );
}

interface GhostButtonProps {
  label: string;
  onPress: () => void;
  height?: number;
  style?: ViewStyle | ViewStyle[];
}

/** Acción secundaria: borde hairline, sin relleno (steppers ±15 s, sesión suelta, terminar). */
export function GhostButton({ label, onPress, height = 48, style }: GhostButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.ghost, { height }, pressed && styles.pressed, style]}
    >
      <DataText size={13} weight="semibold">
        {label}
      </DataText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    height: 56,
    borderRadius: 3,
    backgroundColor: colors.plate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghost: {
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  pressed: {
    opacity: 0.85,
  },
  off: {
    opacity: 0.4,
  },
});
