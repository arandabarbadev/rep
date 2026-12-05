import { StyleSheet, View } from 'react-native';

import { Label } from '@/components/data-text';
import { colors } from '@/theme';
import type { ExerciseType } from '@/types';

/** Chip de tipo: FUERZA · CALISTENIA · CARDIO · MOVILIDAD · COMBATE. Dato, sin color. */
export function TypeChip({ type }: { type: ExerciseType }) {
  return (
    <View style={styles.chip}>
      <Label size={9} tracking={1.44} color={colors.ink}>
        {type}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
});
