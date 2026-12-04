import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

const MORNING_ALARM_ID = 6040001;
const MORNING_ALARM_CHANNEL = "morning-alarm";

export async function requestNativeAlarmPermissions() {
  if (!Capacitor.isNativePlatform()) {
    return { granted: false, reason: "native-app-required" };
  }

  const notificationPermission = await LocalNotifications.requestPermissions();
  if (notificationPermission.display !== "granted") {
    return { granted: false, reason: "notifications" };
  }

  if (Capacitor.getPlatform() === "android") {
    let exactAlarmPermission =
      await LocalNotifications.checkExactNotificationSetting();
    if (exactAlarmPermission.exact_alarm !== "granted") {
      exactAlarmPermission =
        await LocalNotifications.changeExactNotificationSetting();
    }
    if (exactAlarmPermission.exact_alarm !== "granted") {
      return { granted: false, reason: "exact-alarm" };
    }
  }

  return { granted: true };
}

export async function scheduleNativeMorningAlarm(settings) {
  if (!Capacitor.isNativePlatform()) {
    return { scheduled: false, reason: "native-app-required" };
  }

  const pending = await LocalNotifications.getPending();
  if (pending.notifications.some(({ id }) => id === MORNING_ALARM_ID)) {
    await LocalNotifications.cancel({
      notifications: [{ id: MORNING_ALARM_ID }]
    });
  }

  if (!settings.morning_alarm) {
    return { scheduled: false, reason: "disabled" };
  }

  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== "granted") {
    return { scheduled: false, reason: "notifications" };
  }

  if (Capacitor.getPlatform() === "android") {
    const exactAlarmPermission =
      await LocalNotifications.checkExactNotificationSetting();
    if (exactAlarmPermission.exact_alarm !== "granted") {
      return { scheduled: false, reason: "exact-alarm" };
    }
    await LocalNotifications.createChannel({
      id: MORNING_ALARM_CHANNEL,
      name: "Morning alarm",
      description: "Your daily Commitly planning alarm",
      importance: 5,
      visibility: 1,
      vibration: true
    });
  }

  const [hour, minute] = settings.morning_alarm_time.split(":").map(Number);
  const result = await LocalNotifications.schedule({
    notifications: [
      {
        id: MORNING_ALARM_ID,
        title: "Good morning — start your day",
        body: "Tap to open Commitly and plan today's quests.",
        channelId: Capacitor.getPlatform() === "android"
          ? MORNING_ALARM_CHANNEL
          : undefined,
        sound: Capacitor.getPlatform() === "ios" ? "default" : undefined,
        extra: { type: "morning" },
        schedule: {
          on: { hour, minute },
          every: "day",
          allowWhileIdle: true,
          isExactNotification: true,
          exactAlarmRequired: true
        }
      }
    ]
  });

  if (result.warning) {
    throw new Error(result.warning.message);
  }

  return { scheduled: true };
}
