/**
 * motivationNotification.ts
 * ------------------------------------------------------------------
 * SCHEDULED NOTIFICATION untuk kutipan motivasi harian.
 *
 * Jadwal yang dipasang:
 *   - 07:00 pagi (jadwal utama harian)
 *   - 11:00 pagi (jadwal tambahan untuk keperluan demo)
 *
 * Cara kerja & trigger:
 *   - User mengaktifkan / menonaktifkan lewat tombol di bawah tombol
 *     "KUTIPAN BARU" pada `MotivationCard.tsx` di Dashboard member.
 *   - Preferensi ON/OFF disimpan secara lokal memakai `expo-secure-store`
 *     agar status tombol tetap konsisten saat aplikasi dibuka ulang.
 *   - Menggunakan trigger `SchedulableTriggerInputTypes.DAILY` agar
 *     berulang otomatis setiap hari pada jam yang ditentukan.
 */
import {
  ensureNotificationPermissions,
  hasNotificationChannel,
  NOTIFICATION_CHANNELS,
  TriGymNotificationData,
} from "@/notifications/notificationConfig";
import { fetchMotivationQuote } from "@/services/quoteService";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const MOTIVATION_ENABLED_KEY = "trigym_motivation_notif_enabled";

/** Daftar identifier tetap supaya mudah dibatalkan saat user toggle OFF. */
export const MOTIVATION_SCHEDULES = [
  { id: "trigym-motivation-07", hour: 9, minute: 32, label: "09.32" },
  { id: "trigym-motivation-11", hour: 11, minute: 0, label: "11.00" },
] as const;

export interface MotivationScheduleResult {
  ok: boolean;
  reason?: string;
}

/** Membaca status aktif/nonaktif notifikasi motivasi dari penyimpanan lokal. */
export async function isMotivationNotifEnabled(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const value = await SecureStore.getItemAsync(MOTIVATION_ENABLED_KEY);
    return value === "true";
  } catch {
    return false;
  }
}

/**
 * Mengaktifkan scheduled notification motivasi pukul 07.00 dan 11.00 setiap hari.
 * Mengambil satu kutipan dari `fetchMotivationQuote()` (API / fallback lokal)
 * sebagai isi pesan notifikasi.
 */
export async function enableMotivationNotifications(): Promise<MotivationScheduleResult> {
  if (Platform.OS === "web") {
    return {
      ok: false,
      reason: "Notifikasi terjadwal hanya tersedia di Android/iOS.",
    };
  }

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return {
      ok: false,
      reason: "Izin notifikasi ditolak. Aktifkan di Pengaturan HP.",
    };
  }

  // Pastikan jadwal lama dibersihkan dulu agar tidak duplikat
  await cancelMotivationSchedulesOnly();

  const quote = await fetchMotivationQuote();
  const data: TriGymNotificationData = {
    type: "daily-motivation",
    route: "/home",
  };

  for (const schedule of MOTIVATION_SCHEDULES) {
    await Notifications.scheduleNotificationAsync({
      identifier: schedule.id,
      content: {
        title: `💪 Motivasi TriGym (${schedule.label})`,
        body: `"${quote.text}" — ${quote.author}`,
        sound: true,
        data,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: schedule.hour,
        minute: schedule.minute,
        ...(Platform.OS === "android" &&
        hasNotificationChannel(NOTIFICATION_CHANNELS.motivation)
          ? { channelId: NOTIFICATION_CHANNELS.motivation }
          : {}),
      },
    });
  }

  await SecureStore.setItemAsync(MOTIVATION_ENABLED_KEY, "true");
  return { ok: true };
}

/** Membatalkan seluruh jadwal motivasi (07.00 & 11.00) dan menyimpan status OFF. */
export async function disableMotivationNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  await cancelMotivationSchedulesOnly();
  await SecureStore.setItemAsync(MOTIVATION_ENABLED_KEY, "false");
}

async function cancelMotivationSchedulesOnly(): Promise<void> {
  await Promise.all(
    MOTIVATION_SCHEDULES.map(async (schedule) => {
      try {
        await Notifications.cancelScheduledNotificationAsync(schedule.id);
      } catch {
        // Abaikan jika jadwal belum pernah dibuat
      }
    }),
  );
}
