import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { PrimaryAction } from '@/components/buttons';
import { DataText } from '@/components/data-text';
import { PlateText } from '@/components/plate-text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';

/**
 * La 404 del mundo (fase de entrega del APK): si el sistema abre la app con
 * una URL que no existe (intent del instalador, enlace viejo), se vuelve al
 * directo solo — en esta app no hay nada legítimo fuera del entrenamiento.
 */
export default function NotFoundScreen() {
  useEffect(() => {
    router.replace('/');
  }, []);

  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: top }]}>
      <View style={styles.body}>
        <PlateText size={20}>Fuera de antena</PlateText>
        <DataText size={13} dim style={styles.text}>
          Esa ruta no existe. Volviendo al directo…
        </DataText>
        <PrimaryAction
          label="VOLVER AL ENTRENAMIENTO"
          onPress={() => router.replace('/')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  text: {
    textAlign: 'center',
    lineHeight: 19,
  },
});
