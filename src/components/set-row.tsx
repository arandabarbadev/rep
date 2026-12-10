import { StyleSheet, View } from 'react-native';

import { DataText, Label } from '@/components/data-text';
import { colors } from '@/theme';

export type SetState = 'done' | 'current' | 'pending';

/** Unidad de la fila: serie o ronda (el tipo manda — critique P2, fase 4). */
export type RowUnit = 'serie' | 'ronda';

interface Props {
  /** Número de serie, 1-based. */
  index: number;
  /** Registro de la serie («60 KG × 8») o «—» si está pendiente. */
  log: string;
  state: SetState;
  /** Serie (S) o ronda (R): en combate las filas son rondas. */
  unit?: RowUnit;
}

/**
 * Fila de serie: número + marca de estado + registro en mono.
 * Hecha: relleno con tinta. En curso: hairline vivo azul a la izquierda.
 */
export function SetRow({ index, log, state, unit = 'serie' }: Props) {
  const ink = state === 'pending' ? colors.inkOff : colors.ink;
  return (
    <View style={[styles.row, state === 'current' && styles.current]}>
      <DataText size={12} weight="semibold" color={ink} style={styles.sn}>
        {`${unit === 'ronda' ? 'R' : 'S'}${index}`}
      </DataText>
      {state === 'done' && (
        <DataText size={13} weight="semibold">
          ✓
        </DataText>
      )}
      {state === 'current' && (
        <Label size={9} tracking={1.44} color={colors.rest}>
          EN CURSO
        </Label>
      )}
      <DataText size={13} weight="semibold" color={ink} style={styles.log}>
        {log}
      </DataText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  current: {
    borderLeftWidth: 2,
    borderLeftColor: colors.rest,
  },
  sn: {
    width: 22,
  },
  log: {
    marginLeft: 'auto',
  },
});
