/**
 * qr_styles.ts  (gaya halaman SCAN QR CHECK-IN)
 */
import { StyleSheet } from "react-native";
import { ThemeColors } from "@/const/theme";

export const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    qrBody: { alignItems: "center", gap: 12, paddingVertical: 8 },
    hint: { color: c.textSoft, fontSize: 13, textAlign: "center" },

    /* Bingkai kamera scanner */
    cameraBox: {
      width: "100%",
      aspectRatio: 1,
      borderRadius: 16,
      overflow: "hidden",
      backgroundColor: c.deep,
      borderWidth: 2,
      borderColor: c.divider,
      position: "relative",
    },
    camera: {
      flex: 1,
    },
    /* Kotak panduan di tengah kamera */
    scanOverlay: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: "center",
      justifyContent: "center",
    },
    scanGuide: {
      width: 190,
      height: 190,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: c.cta,
      backgroundColor: "transparent",
    },

    /* State izin kamera */
    permissionBox: {
      width: "100%",
      aspectRatio: 1,
      borderRadius: 16,
      backgroundColor: c.deep,
      borderWidth: 1,
      borderColor: c.divider,
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
      gap: 12,
    },
    permissionText: {
      color: c.textSoft,
      fontSize: 13,
      lineHeight: 19,
      textAlign: "center",
    },

    /* Info member yang sedang check-in */
    memberInfoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    name: { color: c.text, fontSize: 14, fontWeight: "700" },
    code: { color: c.textMuted, fontSize: 13, fontWeight: "700" },

    /* Kotak hasil scan */
    resultBox: {
      backgroundColor: c.deep,
      borderRadius: 12,
      padding: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    resultText: {
      flex: 1,
      fontSize: 13,
      fontWeight: "600",
      lineHeight: 18,
    },

    /* Tombol utilitas kamera */
    torchButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
  });
