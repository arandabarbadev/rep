import { useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import {
  Oswald_500Medium,
  Oswald_600SemiBold,
  Oswald_700Bold,
  useFonts,
} from '@expo-google-fonts/oswald';
import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
  IBMPlexMono_600SemiBold,
  IBMPlexMono_700Bold,
  useFonts as usePlexFonts,
} from '@expo-google-fonts/ibm-plex-mono';

import { DATABASE_NAME, initDatabase } from '@/db/schema';
import { configureAudioSession } from '@/services/feedback';
import { onRestNotificationReceived } from '@/services/rest-timer';
import { syncPendingSessions } from '@/services/sync';
import { useAuthStore } from '@/stores/auth';
import { useLibraryStore } from '@/stores/library';
import { useRestStore } from '@/stores/rest';
import { useSessionStore } from '@/stores/session';
import { useSettingsStore } from '@/stores/settings';
import { colors, fonts } from '@/theme';

SplashScreen.preventAutoHideAsync();

// Cabecera nativa de las pantallas de detalle: negro de producción, título en placa Oswald.
const detailHeader = {
  headerShown: true,
  headerStyle: {
    backgroundColor: colors.ground,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  headerTintColor: colors.ink,
  headerTitleStyle: {
    fontFamily: fonts.plateMedium,
    fontSize: 15,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.ink,
  },
  headerShadowVisible: false,
  headerBackTitleVisible: false,
} as const;

/**
 * Arranca los stores sobre la base de datos ya migrada y sembrada (onInit de
 * SQLiteProvider corre antes de renderizar hijos, según la doc oficial).
 */
function DbGate({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const settingsReady = useSettingsStore((s) => s.loaded);
  const libraryReady = useLibraryStore((s) => s.loaded);
  const authUser = useAuthStore((s) => s.user);

  useEffect(() => {
    void useSettingsStore.getState().init(db);
    void useLibraryStore.getState().init(db);
    void useSessionStore.getState().init(db);
    // Ley del pliego: la sesión de audio se abre UNA vez en modo mezcla
    // (iOS mixWithOthers / Android sin foco) — Spotify jamás se toca.
    void configureAudioSession();
    // La notificación del descanso cierra el reloj venga de la pestaña que
    // venga; su háptica suena solo si llegó en su momento.
    return onRestNotificationReceived(() => void useRestStore.getState().resolveEnd());
  }, [db]);

  // Login de Firebase (fase 7, opcional): despertar el estado de sesión y
  // vaciar la cola al entrar y al volver del segundo plano (reintentos).
  useEffect(() => {
    const unsub = useAuthStore.getState().init();
    // Primer reintento: ya hay sesión y quizá quedó cola de la última vez.
    void syncPendingSessions(db);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncPendingSessions(db);
    });
    return () => {
      unsub();
      sub.remove();
    };
  }, [db]);

  // Al iniciar sesión con la cola ya vista: vaciarla de inmediato.
  useEffect(() => {
    if (authUser) void syncPendingSessions(db);
  }, [db, authUser]);

  if (!settingsReady || !libraryReady) return null;
  return <>{children}</>;
}

export default function RootLayout() {
  const [oswaldLoaded, oswaldError] = useFonts({
    Oswald_500Medium,
    Oswald_600SemiBold,
    Oswald_700Bold,
  });
  const [plexLoaded, plexError] = usePlexFonts({
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
    IBMPlexMono_700Bold,
  });
  const ready = (oswaldLoaded && plexLoaded) || oswaldError !== null || plexError !== null;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase}>
        <DbGate>
          <Stack screenOptions={{ headerShown: false, contentStyle: styles.content }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="rutina/[id]" options={detailHeader} />
            <Stack.Screen name="rutina/editar" options={detailHeader} />
            <Stack.Screen name="selector" options={detailHeader} />
            <Stack.Screen name="crear-ejercicio" options={detailHeader} />
            <Stack.Screen name="sesion/[id]" options={detailHeader} />
            <Stack.Screen name="ejercicio/[id]" options={detailHeader} />
          </Stack>
        </DbGate>
      </SQLiteProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    backgroundColor: colors.ground,
  },
});
