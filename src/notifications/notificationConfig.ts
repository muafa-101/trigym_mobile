/**
 * notificationConfig.ts
 * ------------------------------------------------------------------
 * Pusat konfigurasi global `expo-notifications` untuk aplikasi TriGym.
 *
 * Berisi:
 *   1. Handler foreground (`setNotificationHandler`) supaya notifikasi
 *      tetap tampil sebagai banner & berbunyi saat aplikasi sedang dibuka.
 *   2. Daftar ID Android Notification Channel (wajib untuk Android 8+).
 *   3. Tipe data payload (`TriGymNotificationData`) untuk in-app routing.
 *   4. Helper izin notifikasi (`ensureNotificationPermissions`).
 */
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

/** ID channel Android agar tiap jenis notifikasi bisa diatur terpisah di HP. */
export const NOTIFICATION_CHANNELS = {
  checkIn: "checkin-status",
  motivation: "daily-motivation",
  announcement: "gym-announcement",
} as const;

/** Jenis notifikasi yang dikenali oleh listener & routing aplikasi. */
export type TriGymNotificationType =
  | "checkin-reminder"
  | "daily-motivation"
  | "gym-announcement";

/** Kategori informasi khusus untuk remote push notification. */
export type GymAnnouncementCategory =
  | "lost-item"
  | "maintenance"
  | "general";

/** Bentuk `content.data` yang dikirim di setiap notifikasi TriGym. */
export interface TriGymNotificationData {
  type?: TriGymNotificationType;
  route?: string;
  category?: GymAnnouncementCategory;
  [key: string]: unknown;
}

/**
 * Mengatur perilaku notifikasi ketika aplikasi berada di FOREGROUND.
 * Dipanggil sekali di level atas `src/app/_layout.tsx`.
 */
export function configureNotificationHandler(): void {
  if (Platform.OS === "web") return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const createdChannels = new Set<string>();

/** Cek apakah channel Android berhasil dibuat di runtime saat ini. */
export function hasNotificationChannel(channelId: string): boolean {
  return createdChannels.has(channelId);
}

/**
 * Membuat seluruh Notification Channel di Android (no-op di iOS & web).
 * Di Android 13+, channel juga membantu dialog izin tampil dengan benar.
 */
export async function setupAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== "android") return;

  const channels = [
    {
      id: NOTIFICATION_CHANNELS.checkIn,
      name: "Status Check-In",
      importance: AndroidImportance.HIGH,
    },
    {
      id: NOTIFICATION_CHANNELS.motivation,
      name: "Motivasi Harian",
      importance: AndroidImportance.DEFAULT,
    },
    {
      id: NOTIFICATION_CHANNELS.announcement,
      name: "Pengumuman Gym",
      importance: AndroidImportance.MAX,
    },
  ];

  // shortcut: sequential + try/catch karena sebagian versi Expo Go melempar NPE saat membuat channel
  for (const ch of channels) {
    if (createdChannels.has(ch.id)) continue;
    try {
      await Notifications.setNotificationChannelAsync(ch.id, {
        name: ch.name,
        importance: ch.importance,
      });
      createdChannels.add(ch.id);
    } catch (err) {
      console.warn(`Gagal membuat channel "${ch.id}", pakai default:`, err);
    }
  }
}

/**
 * Mengecek dan meminta izin notifikasi ke sistem operasi.
 * Mengembalikan `true` jika izin diberikan.
 */
export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  await setupAndroidNotificationChannels();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === "granted") {
    return true;
  }

  const { status: finalStatus } = await Notifications.requestPermissionsAsync();
  return finalStatus === "granted";
}
