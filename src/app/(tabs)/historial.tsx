import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { ScreenRoot } from '@/components/screen-root';
import { formatThousands, sampleSessions } from '@/data/sample';
import { colors } from '@/theme';

export default function HistorialScreen() {
  return (
    <ScreenRoot focus="REGISTRO">
      <View style={styles.pageHead}>
        <PlateText size={22} tracking={0.66}>
          Historial
        </PlateText>
        <Label size={9} tracking={1.62} style={styles.pageCaption}>
          Cada sesión, en el archivo
        </Label>
      </View>
      <View style={styles.list}>
        {sampleSessions.map((s, i) => {
          const last = i === sampleSessions.length - 1;
          const parts = [
            `${s.durationMin} MIN`,
            s.volumeKg !== null ? `${formatThousands(s.volumeKg)} KG` : null,
            `${s.exercises.length} EJERCICIOS`,
          ];
          const meta = parts.filter(Boolean).join(' · ');
          return (
            <Pressable
              key={s.id}
              onPress={() => router.push(`/sesion/${s.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`Abrir sesión del ${s.date}`}
              style={[styles.row, last && styles.rowLast]}
            >
              <View style={styles.rowHead}>
                <PlateText size={16} style={styles.rowName}>
                  {s.routineName}
                </PlateText>
                <DataText size={11} weight="semibold" tracking={1.2} dim>
                  {s.date}
                </DataText>
              </View>
              <DataText size={12} dim style={styles.rowMeta}>
                {meta}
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
