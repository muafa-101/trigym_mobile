/**
 * pushTokenService.ts
 * ------------------------------------------------------------------
 * PUSH TOKEN REGISTRATION & persiapan REMOTE PUSH NOTIFICATION.
 *
 * Remote push dipakai oleh admin gym untuk mengirim informasi khusus
 * kondisi gym terkini lewat Expo Push Notification Tool:
 *   https://expo.dev/notifications
 *
 * Contoh kasus:
 *   1. Informasi barang hilang (lost-item)
 *   2. Informasi perbaikan alat gym (maintenance)
 *
 * Catatan penting Expo SDK 58:
 *   - Push token HANYA bisa dibuat di perangkat fisik (`Device.isDevice`).
 *   - `getExpoPushTokenAsync({ projectId })` membutuhkan EAS `projectId`
 *     di `app.json` (`expo.extra.eas.projectId`).
 */
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import {
  ensureNotificationPermissions,
  TriGymNotificationData,
} from "@/notifications/notificationConfig";

export interface PushTokenResult {
  token: string | null;
  error: string | null;
  isPhysicalDevice: boolean;
  projectId: string | null;
}

export interface RemotePushSample {
  label: string;
  title: string;
  body: string;
  data: TriGymNotificationData;
}

/**
 * Contoh payload JSON siap pakai untuk dites di web Expo Push Tool
 * (https://expo.dev/notifications).
 */
export const SAMPLE_REMOTE_PAYLOADS: RemotePushSample[] = [
  {
    label: "Barang Hilang",
    title: "🎒 Info Barang Hilang - TriGym",
    body: "Ditemukan botol minum hitam di dekat rak dumbbell. Silakan ambil di resepsionis.",
    data: {
      type: "gym-announcement",
      category: "lost-item",
      route: "/home",
    },
  },
  {
    label: "Perbaikan Alat",
    title: "🔧 Info Perbaikan Alat - TriGym",
    body: "Treadmill nomor 2 sedang dalam perbaikan hingga besok pagi. Mohon maaf atas ketidaknyamanannya.",
    data: {
      type: "gym-announcement",
      category: "maintenance",
      route: "/home",
    },
  },
];

/** Mengambil EAS projectId dari konfigurasi `app.json` / build EAS. */
function getEasProjectId(): string | null {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    null
  );
}

/**
 * Mendaftarkan perangkat dan mengambil Expo Push Token.
 * Dipanggil dari tombol "GENERATE TOKEN" di halaman Admin.
 */
export async function registerForPushTokenAsync(): Promise<PushTokenResult> {
  const projectId = getEasProjectId();

  if (Platform.OS === "web") {
    return {
      token: null,
      error: "Remote push token hanya tersedia di aplikasi Android/iOS.",
      isPhysicalDevice: false,
      projectId,
    };
  }

  if (!Device.isDevice) {
    return {
      token: null,
      error: "Harus dijalankan di HP fisik (bukan emulator/simulator) untuk membuat push token.",
      isPhysicalDevice: false,
      projectId,
    };
  }

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return {
      token: null,
      error: "Izin notifikasi belum diberikan. Aktifkan izin notifikasi di Pengaturan HP.",
      isPhysicalDevice: true,
      projectId,
    };
  }

  try {
    const tokenResponse = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();

    return {
      token: tokenResponse.data,
      error: null,
      isPhysicalDevice: true,
      projectId,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mendapatkan Expo Push Token.";

    return {
      token: null,
      error: projectId
        ? message
        : `${message}\n\nTip: Jalankan \`npx eas-cli init\` agar \`extra.eas.projectId\` otomatis terisi di app.json.`,
      isPhysicalDevice: true,
      projectId,
    };
  }
}
