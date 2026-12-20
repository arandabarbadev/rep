import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GhostButton, PrimaryAction } from '@/components/buttons';
import { DataText, Label } from '@/components/data-text';
import { colors } from '@/theme';

interface Props {
  title: string;
  /** Valor inicial tal como se pinta («62,5»). */
  initial: string;
  allowDecimal: boolean;
  onConfirm: (value: number) => void;
  onCancel: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Teclado numérico propio del mundo (pliego): teclas de una mano, dígitos en
 * mono, coma decimal y borrado. Vive en la barra fijada al pie.
 */
export function NumericKeypad({ title, initial, allowDecimal, onConfirm, onCancel }: Props) {
  const [text, setText] = useState(initial);

  const tap = (k: string) => {
    if (text.length >= 8) return;
    setText(text + k);
  };
  const back = () => setText((t) => t.slice(0, -1));
  const confirm = () => {
    // La coma tecleada es decimal española: a número con punto.
    const v = parseFloat(text.replace(',', '.'));
    onConfirm(Number.isFinite(v) && text.trim() !== '' ? v : 0);
  };

  return (
    <View style={styles.pad}>
      <Label size={9} tracking={1.62}>
        {title}
      </Label>
      <DataText size={22} weight="bold" style={styles.readout} allowFontScaling={false}>
        {text || '0'}
      </DataText>
      <View style={styles.grid}>
        {KEYS.map((k) => (
          <Pressable
            key={k}
            onPress={() => tap(k)}
            accessibilityRole="button"
            accessibilityLabel={`Tecla ${k}`}
            style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
          >
            <DataText size={17} weight="bold">
              {k}
            </DataText>
          </Pressable>
        ))}
        {allowDecimal ? (
          <Pressable
            onPress={() => text.indexOf(',') === -1 && setText(text + ',')}
            accessibilityRole="button"
            accessibilityLabel="Coma decimal"
            style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
          >
            <DataText size={17} weight="bold">
              ,
            </DataText>
          </Pressable>
        ) : (
          <View style={styles.key} />
        )}
        <Pressable
          onPress={() => tap('0')}
          accessibilityRole="button"
          accessibilityLabel="Tecla 0"
          style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
        >
          <DataText size={17} weight="bold">
            0
          </DataText>
        </Pressable>
        <Pressable
          onPress={back}
          accessibilityRole="button"
          accessibilityLabel="Borrar"
          style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
        >
          {/* ← (U+2190): IBM Plex Mono no trae ⌫ (U+232B) y Android pintaría un
              tofu (el «rectángulo con X»); la flecha existe en la fuente. */}
          <DataText size={17} weight="bold">
            ←
          </DataText>
        </Pressable>
      </View>
      <View style={styles.actions}>
        <GhostButton label="CANCELAR" onPress={onCancel} height={56} style={styles.action} />
        <PrimaryAction label="OK" onPress={confirm} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    gap: 10,
  },
  readout: {
    minHeight: 30,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  key: {
    width: '30.5%',
    height: 48,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.panel,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  action: {
    flex: 1,
  },
});
