/**
 * haptics.ts
 * ------------------------------------------------------------------
 * Helper untuk memberikan umpan balik getaran (Haptic Feedback)
 * menggunakan `expo-haptics`.
 *
 * Dipakai saat:
 *   - Scan QR check-in berhasil (Success)
 *   - Member sudah check-in sebelumnya (Warning)
 *   - QR tidak valid atau membership berakhir (Error)
 *   - Interaksi tombol penting seperti flash kamera / check-out (Light impact)
 */
import * as Haptics from "expo-haptics";

/** Getaran sukses (misal saat QR check-in berhasil). */
export async function triggerSuccessHaptic(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Abaikan jika perangkat tidak mendukung haptic
  }
}

/** Getaran peringatan (misal saat sudah check-in). */
export async function triggerWarningHaptic(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    // Abaikan jika perangkat tidak mendukung haptic
  }
}

/** Getaran error (misal QR tidak dikenali atau membership habis). */
export async function triggerErrorHaptic(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // Abaikan jika perangkat tidak mendukung haptic
  }
}

/** Getaran ringan untuk interaksi tombol (misal toggle flash / check-out). */
export async function triggerLightHaptic(): Promise<void> {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    // Abaikan jika perangkat tidak mendukung haptic
  }
}
