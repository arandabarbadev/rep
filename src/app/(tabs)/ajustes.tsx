import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { ScreenRoot } from '@/components/screen-root';
import { colors } from '@/theme';

type Units = 'kg' | 'lb';

export default function AjustesScreen() {
  // Fase 1: estado local de demostración; el ajuste real persiste desde la fase 2 (Zustand + SQLite).
  const [sound, setSound] = useState(false);
  const [units, setUnits] = useState<Units>('kg');

  return (
    <ScreenRoot focus="CONFIG">
      <View style={styles.pageHead}>
        <PlateText size={22} tracking={0.66}>
          Ajustes
        </PlateText>
      </View>

      <View style={styles.section}>
        <Label size={9} tracking={1.62}>
          Temporizador
        </Label>
        <View style={styles.row} accessibilityLabel="Sonido del descanso">
          <DataText size={15}>Sonido del descanso</DataText>
          <Switch
            value={sound}
            onValueChange={setSound}
            trackColor={{ false: colors.hairlineStrong, true: colors.ink }}
            thumbColor={colors.plate}
          />
        </View>
        <DataText size={11} weight="light" dim style={styles.caption}>
          Apagado: la app avisa con vibración y notificación. Nunca interrumpe tu música.
        </DataText>
      </View>

      <View style={styles.section}>
        <Label size={9} tracking={1.62}>
          Unidades
        </Label>
        <View style={styles.segment}>
          {(['kg', 'lb'] as const).map((u) => {
            const on = units === u;
            return (
              <Pressable
                key={u}
                onPress={() => setUnits(u)}
                accessibilityRole="button"
                accessibilityLabel={`Unidades en ${u}`}
                style={[styles.segBtn, on && styles.segOn, u === 'lb' && styles.segRight]}
              >
                <DataText size={13} weight="semibold" color={on ? colors.plateInk : colors.inkDim}>
                  {u}
                </DataText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Label size={9} tracking={1.62}>
          Acerca de
        </Label>
        <View style={styles.about}>
          <DataText size={13}>REP 0.1.0 · FASE 1 (DEMO)</DataText>
          <DataText size={13} dim style={styles.aboutLine}>
            Biblioteca de ejercicios: free-exercise-db (yuhonas), The Unlicense — dominio público.
          </DataText>
          <DataText size={13} dim style={styles.aboutLine}>
            Los datos de esta versión son de muestra.
          </DataText>
        </View>
      </View>
    </ScreenRoot>
  );
}

const styles = StyleSheet.create({
  pageHead: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 10,
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  caption: {
    lineHeight: 16,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    borderRadius: 3,
    overflow: 'hidden',
  },
  segBtn: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segOn: {
    backgroundColor: colors.ink,
  },
  segRight: {
    borderLeftWidth: 1,
    borderLeftColor: colors.hairlineStrong,
  },
  about: {
    gap: 6,
  },
  aboutLine: {
    lineHeight: 18,
  },
});
