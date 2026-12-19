/**
 * checkInNotification.ts
 * ------------------------------------------------------------------
 * LOCAL NOTIFICATION (STATIS) saat user sedang check-in di gym.
 *
 * Cara kerja & trigger:
 *   - Trigger TAMPIL : dipanggil otomatis ketika `myActiveVisit` aktif
 *     (setelah member berhasil check-in).
 *   - Trigger HILANG : dipanggil otomatis ketika member melakukan
 *     check-out (atau saat sesi aktif sudah berakhir).
 *   - Saat ditekan   : membawa payload `{ type: "checkin-reminder", route: "/home" }`
 *     yang dibaca `notificationListeners.ts` untuk membuka `/home`
 *     supaya member bisa langsung menekan tombol CHECK-OUT.
 */
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import {
  ensureNotificationPermissions,
  hasNotificationChannel,
  NOTIFICATION_CHANNELS,
  TriGymNotificationData,
} from "@/notifications/notificationConfig";
import { formatTime } from "@/utils/dateHelpers";

/** Identifier tetap supaya notifikasi lama selalu tertimpa, tidak dobel. */
export const CHECK_IN_NOTIFICATION_ID = "trigym-checkin-active";

/**
 * Menampilkan notifikasi statis bahwa user sedang berlatih di gym.
 * Di Android disetel `sticky: true` dan `autoDismiss: false` agar tetap
 * menempel di panel notifikasi sampai user menekan CHECK-OUT.
 */
export async function showCheckInNotification(
  checkInAtIso: string,
  memberName?: string,
): Promise<boolean> {
  if (Platform.OS === "web") return false;

  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  const checkInTime = formatTime(new Date(checkInAtIso));
  const data: TriGymNotificationData = {
    type: "checkin-reminder",
    route: "/home",
  };

  await Notifications.scheduleNotificationAsync({
    identifier: CHECK_IN_NOTIFICATION_ID,
    content: {
      title: "🏋️ Kamu Sedang Berlatih di TriGym",
      body: memberName
        ? `${memberName}, check-in pukul ${checkInTime}. Ketuk untuk kembali ke Dashboard & CHECK-OUT.`
        : `Check-in pukul ${checkInTime}. Ketuk untuk kembali ke Dashboard & CHECK-OUT.`,
      data,
      sticky: true,
      autoDismiss: false,
      sound: false,
    },
    trigger:
      Platform.OS === "android" &&
      hasNotificationChannel(NOTIFICATION_CHANNELS.checkIn)
        ? { channelId: NOTIFICATION_CHANNELS.checkIn }
        : null,
  });

  return true;
}

/**
 * Menghapus notifikasi statis check-in dari panel notifikasi
 * dan membatalkan jadwalnya jika masih tertunda.
 */
export async function dismissCheckInNotification(): Promise<void> {
  if (Platform.OS === "web") return;

  try {
    await Notifications.dismissNotificationAsync(CHECK_IN_NOTIFICATION_ID);
  } catch {
    // Abaikan jika notifikasi sudah terhapus oleh user/OS
  }

  try {
    await Notifications.cancelScheduledNotificationAsync(CHECK_IN_NOTIFICATION_ID);
  } catch {
    // Abaikan jika tidak ada jadwal dengan identifier ini
  }
}
