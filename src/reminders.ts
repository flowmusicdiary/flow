import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Los recordatorios son notificaciones locales: se programan en el propio móvil, sin servidor. */
export const remindersSupported = Platform.OS !== 'web';

const CHANNEL = 'practice-reminder';

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Pide permiso y programa el aviso diario. Devuelve false si el usuario no da permiso. */
export async function scheduleDailyReminder(hour: number, minute: number, title: string, body: string) {
  if (!remindersSupported) return false;
  const perm = await Notifications.getPermissionsAsync();
  let granted = perm.granted;
  if (!granted && perm.canAskAgain) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Flow', importance: Notifications.AndroidImportance.DEFAULT });
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
  });
  return true;
}

export async function cancelReminders() {
  if (!remindersSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
