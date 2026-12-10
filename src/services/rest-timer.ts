import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { useSettingsStore } from '@/stores/settings';

/** Canales Android: el aviso principal del descanso es vibración + notificación;
 *  el sonido solo existe si el usuario lo activa (ley del silencio del pliego). */
const CHANNEL_REST = 'descanso';
const CHANNEL_REST_SOUND = 'descanso-sonido';

let permissionGranted: boolean | null = null;

// Cómo se presenta una notificación del descanso con la app ABIERTA: no se
// enseña (el aviso en primer plano lo dan la háptica y el beep); en segundo
// plano o cerrada la presenta el sistema con la vibración del canal.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export function onRestNotificationReceived(cb: () => void): () => void {
  const sub = Notifications.addNotificationReceivedListener((n) => {
    if (n.request.content.data?.kind === 'rest') cb();
  });
  return () => sub.remove();
}

async function ensureChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const vibrate = { enableVibrate: true, vibrationPattern: [0, 400, 150, 400] };
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_REST, {
      name: 'Descanso',
      importance: Notifications.AndroidImportance.HIGH,
      sound: null,
      ...vibrate,
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_REST_SOUND, {
      name: 'Descanso con sonido',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      ...vibrate,
    });
  } catch {
    // Un canal que no se pueda crear jamás rompe un entrenamiento.
  }
}

/** Permiso de notificaciones, pedido la primera vez que arranca un descanso.
 *  En Android 13+ el canal debe existir ANTES de que aparezca el diálogo. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (permissionGranted !== null) return permissionGranted;
  await ensureChannels();
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) {
      permissionGranted = true;
      return true;
    }
    if (!settings.canAskAgain) {
      permissionGranted = false;
      return false;
    }
    const asked = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
    permissionGranted = asked.granted;
  } catch {
    permissionGranted = false;
  }
  return permissionGranted;
}

/** Programa el aviso del fin de descanso. La dispara el SISTEMA: llega a su
 *  hora aunque la app esté cerrada (pliego: funciona en segundo plano). */
export async function scheduleRestAlert(
  seconds: number,
  exerciseName: string,
): Promise<void> {
  if (seconds <= 0) return;
  if (!(await ensureNotificationPermission())) return;
  const soundOn = useSettingsStore.getState().timerSound;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Descanso terminado',
        body: `Siguiente serie: ${exerciseName}`,
        data: { kind: 'rest' },
        // iOS: el sonido es por notificación. Android: lo manda el canal.
        sound: soundOn ? 'default' : false,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: soundOn ? CHANNEL_REST_SOUND : CHANNEL_REST,
      },
    });
  } catch {
    // Sin notificación programada, el reloj en pantalla sigue contando.
  }
}

/** Cancela el aviso pendiente (saltar el descanso, ±15 s reprograman). */
export async function cancelRestAlert(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // nada pendiente que cancelar
  }
}
