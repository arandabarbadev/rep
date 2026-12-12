import { StyleSheet, View } from 'react-native';

import { DataText } from '@/components/data-text';
import { colors } from '@/theme';

interface Props {
  /** Segundos restantes. */
  seconds: number;
  /** Contexto del descanso: «TRAS SERIE 2 DE 4». */
  afterLabel: string;
}

/**
 * LA FIRMA del mundo: el reloj de asalto. Cuando el descanso corre, su cuenta
 * azul domina la vista desde arriba del contenido; los controles (±15 s y
 * «SIGUIENTE SERIE») viven en la barra fijada al pie, al pulgar.
 * (Fase 1: cuenta en primer plano; el temporizador real —segundo plano,
 * háptica y notificación— llega en la Fase 4.)
 */
export function RestClock({ seconds, afterLabel }: Props) {
  const mm = Math.floor(seconds / 60);
  const ss = seconds % 60;
  const digits = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

  return (
    <View style={styles.zone}>
      <View style={styles.tlabel}>
        <DataText size={10} weight="semibold" tracking={2} color={colors.rest}>
          DESCANSO
        </DataText>
        <DataText size={10} weight="semibold" tracking={2} dim>
          {` — ${afterLabel}`}
        </DataText>
      </View>
      <DataText
        size={112}
        weight="bold"
        color={colors.rest}
        style={styles.digits}
        allowFontScaling={false}
        accessibilityRole="timer"
        accessibilityLabel={`Descanso: quedan ${digits}`}
      >
        {digits}
      </DataText>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: {
    backgroundColor: colors.panel,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
    paddingVertical: 18,
    alignItems: 'center',
    gap: 10,
  },
  tlabel: {
    flexDirection: 'row',
  },
  digits: {
    lineHeight: 118,
  },
});
