import { useEffect } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';

import { GhostButton } from '@/components/buttons';
import { DataText, Label } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { ScreenRoot } from '@/components/screen-root';
import { exportHistoryCsv } from '@/services/csv';
import { useLibraryStore } from '@/stores/library';
import { useSettingsStore, type Units } from '@/stores/settings';
import { colors } from '@/theme';

export default function AjustesScreen() {
  const db = useSQLiteContext();
  const units = useSettingsStore((s) => s.units);
  const timerSound = useSettingsStore((s) => s.timerSound);
  const setUnits = useSettingsStore((s) => s.setUnits);
  const setTimerSound = useSettingsStore((s) => s.setTimerSound);
  const libraryCount = useLibraryStore((s) => s.items.length);

  useEffect(() => {
    void useSettingsStore.getState().init(db);
    void useLibraryStore.getState().init(db);
  }, [db]);

  const exportCsv = async () => {
    try {
      const exported = await exportHistoryCsv(db);
      if (exported === 0) {
        Alert.alert(
          'Historial vacío',
          'Todavía no hay series registradas. Termina una sesión y vuelve a exportarlo.',
        );
      }
    } catch {
      // Sin hoja de compartir disponible (p. ej. web): nada se rompe.
      Alert.alert('No se pudo exportar', 'Este dispositivo no permite compartir archivos ahora.');
    }
  };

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
            value={timerSound}
            onValueChange={(on) => void setTimerSound(db, on)}
            trackColor={{ false: colors.hairlineStrong, true: colors.ink }}
            thumbColor={colors.plate}
          />
        </View>
        <DataText size={11} weight="light" dim style={styles.caption}>
          Apagado por defecto: la app avisa con vibración y notificación, y nunca interrumpe tu música.
        </DataText>
      </View>

      <View style={styles.section}>
        <Label size={9} tracking={1.62}>
          Unidades
        </Label>
        <View style={styles.segment}>
          {(['kg', 'lb'] as const).map((u: Units) => {
            const on = units === u;
            return (
              <Pressable
                key={u}
                onPress={() => void setUnits(db, u)}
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
          Datos
        </Label>
        <GhostButton
          label="EXPORTAR HISTORIAL (CSV)"
          onPress={() => void exportCsv()}
          accessibilityHint="Comparte un archivo CSV con todas tus series registradas"
        />
        <DataText size={11} weight="light" dim style={styles.caption}>
          Una fila por serie registrada, lista para Excel o Google Sheets (pesos en kg).
        </DataText>
      </View>

      <View style={styles.section}>
        <Label size={9} tracking={1.62}>
          Acerca de
        </Label>
        <View style={styles.about}>
          <DataText size={13}>REP 0.5.0</DataText>
          <DataText size={13} dim style={styles.aboutLine}>
            {`Biblioteca: ${libraryCount} ejercicios cargados.`}
          </DataText>
          <DataText size={13} dim style={styles.aboutLine}>
            Datos de free-exercise-db (yuhonas), licencia The Unlicense — dominio público.
          </DataText>
          <DataText size={13} dim style={styles.aboutLine}>
            Rutinas, sesiones e historial viven en tu móvil: todo funciona sin conexión.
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
