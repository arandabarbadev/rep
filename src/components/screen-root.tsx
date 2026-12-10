import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DataText } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { formatToday } from '@/util/dates';
import { colors } from '@/theme';

interface Props {
  /** Descriptor del directo: «TREN SUPERIOR — A», «PLANES», «REGISTRO»… */
  focus?: string;
  /** Opcional solo en el intermedio de carga (los datos aún llegan). */
  children?: ReactNode;
  /** Barra de acción fijada al pie: dentro del alcance del pulgar, siempre visible. */
  bottomBar?: ReactNode;
  /** false para pantallas que gestionan su propio scroll (FlatList). */
  scroll?: boolean;
}

/**
 * Shell de pantalla del mundo: cabecera de emisión (REP + descriptor, fecha a la derecha)
 * sobre el negro de producción, con el contenido desplazándose debajo del hairline.
 * La acción de cada estado vive en bottomBar, fijada al pie.
 */
export function ScreenRoot({ focus, children, bottomBar, scroll = true }: Props) {
  const { top } = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: top }]}>
        <View style={styles.headerRow}>
          <View style={styles.brand}>
            <PlateText size={17}>REP</PlateText>
            {focus ? (
              <PlateText size={11} weight="semibold" tracking={1.54} dim numberOfLines={1} style={styles.focus}>
                {focus}
              </PlateText>
            ) : null}
          </View>
          <DataText size={10} weight="semibold" tracking={1.6} dim>
            {formatToday()}
          </DataText>
        </View>
      </View>
      {scroll ? (
        <ScrollView
          contentContainerStyle={bottomBar ? styles.contentBar : styles.content}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
      {bottomBar ? <View style={styles.bottomBar}>{bottomBar}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  header: {
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  headerRow: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flexShrink: 1,
  },
  focus: {
    flexShrink: 1,
  },
  content: {
    paddingBottom: 24,
  },
  contentBar: {
    paddingBottom: 8,
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.ground,
  },
});
