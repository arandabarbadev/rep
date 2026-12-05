import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { ScreenRoot } from '@/components/screen-root';
import { sampleRoutines } from '@/data/sample';
import { colors } from '@/theme';

export default function RutinasScreen() {
  return (
    <ScreenRoot focus="PLANES">
      <View style={styles.pageHead}>
        <PlateText size={22} tracking={0.66}>
          Rutinas
        </PlateText>
        <Label size={9} tracking={1.62} style={styles.pageCaption}>
          Tus planes de entrenamiento
        </Label>
      </View>
      <View style={styles.list}>
        {sampleRoutines.map((r, i) => {
          const preview = r.exercises.slice(0, 3).map((e) => e.name).join(' · ');
          const last = i === sampleRoutines.length - 1;
          return (
            <Pressable
              key={r.id}
              onPress={() => router.push(`/rutina/${r.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`Abrir ${r.name}`}
              style={[styles.row, last && styles.rowLast]}
            >
              <View style={styles.rowHead}>
                <PlateText size={18} style={styles.rowName}>
                  {r.name}
                </PlateText>
                <DataText size={11} weight="semibold" tracking={1.2} dim>
                  {r.lastUsed}
                </DataText>
              </View>
              <DataText size={12} dim style={styles.rowMeta}>
                {`${r.exercises.length} EJERCICIOS · ${preview}`}
              </DataText>
            </Pressable>
          );
        })}
      </View>
    </ScreenRoot>
  );
}

const styles = StyleSheet.create({
  pageHead: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 6,
  },
  pageCaption: {
    marginTop: 2,
  },
  list: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLast: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowName: {
    flexShrink: 1,
  },
  rowMeta: {
    marginTop: 4,
    textTransform: 'uppercase',
  },
});
