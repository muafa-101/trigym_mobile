/**
 * notificationListeners.ts
 * ------------------------------------------------------------------
 * NOTIFICATION LISTENERS & IN-APP ROUTING.
 *
 * Menangani 3 kondisi notifikasi:
 *   1. Foreground Received (`addNotificationReceivedListener`)
 *      -> Dipicu saat notifikasi masuk ketika aplikasi sedang terbuka.
 *      -> Untuk remote push pengumuman gym (`gym-announcement`), tampilkan
 *         Alert supaya member langsung membaca info penting gym.
 *   2. Notification Tap (`addNotificationResponseReceivedListener`)
 *      -> Dipicu saat user menekan notifikasi (foreground / background).
 *      -> Membaca `content.data.route` dan navigasi dengan `router.push(...)`.
 *   3. Cold Start (`getLastNotificationResponseAsync`)
 *      -> Dipicu saat aplikasi dibuka dari kondisi mati total lewat
 *         ketukan notifikasi.
 */
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Alert, Platform } from "react-native";
import { TriGymNotificationData } from "@/notifications/notificationConfig";

/** Route yang diizinkan dari payload notifikasi agar navigasi selalu aman. */
const ALLOWED_ROUTES = new Set<string>([
  "/home",
  "/qr",
  "/histori",
  "/perpanjang",
  "/admin",
]);

function resolveTargetRoute(data: TriGymNotificationData | undefined): string {
  if (!data?.route) return "/home";
  return ALLOWED_ROUTES.has(data.route) ? data.route : "/home";
}

/**
 * Hook global yang dipasang sekali di `_layout.tsx` saat user sudah login.
 */
export function useNotificationListeners(): void {
  const router = useRouter();
  const lastHandledResponseId = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === "web") return;

    const handleNotificationResponse = (
      response: Notifications.NotificationResponse,
    ) => {
      const responseId = response.notification.request.identifier;
      if (lastHandledResponseId.current === responseId) {
        return;
      }
      lastHandledResponseId.current = responseId;

      const data = response.notification.request.content
        .data as TriGymNotificationData | undefined;
      const targetRoute = resolveTargetRoute(data);

      // Untuk notifikasi check-in, arahkan langsung ke /home untuk checkout
      if (targetRoute === "/home") {
        router.navigate("/home");
      } else {
        router.push(targetRoute as "/qr" | "/histori" | "/perpanjang" | "/admin");
      }
    };

    // 1. Listener saat notifikasi DITERIMA ketika aplikasi sedang terbuka
    const receivedSub = Notifications.addNotificationReceivedListener(
      (notification) => {
        const content = notification.request.content;
        const data = content.data as TriGymNotificationData | undefined;

        if (data?.type === "gym-announcement") {
          Alert.alert(
            content.title ?? "Pengumuman TriGym",
            content.body ?? "Ada informasi terbaru mengenai kondisi gym.",
          );
        }
      },
    );

    // 2. Listener saat user MENEKAN notifikasi
    const responseSub = Notifications.addNotificationResponseReceivedListener(
      handleNotificationResponse,
    );

    // 3. Cek apakah aplikasi baru dibuka dari kondisi mati lewat tap notifikasi
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          handleNotificationResponse(response);
        }
      })
      .catch(() => {
        // Abaikan jika tidak tersedia di platform tertentu
      });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [router]);
}
