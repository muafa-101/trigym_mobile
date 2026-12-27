/**
 * qr.tsx  (halaman SCAN QR GYM, alamat "/qr")
 * ------------------------------------------------------------------
 * Modul 5 — Device Access:
 *   1. `expo-camera`  : Memindai QR statis gym di pintu masuk (`CameraView`
 *                       + `useCameraPermissions` + `onBarcodeScanned`).
 *   2. `expo-haptics` : Memberikan umpan balik getaran (Success / Warning /
 *                       Error / Light) sesuai hasil check-in.
 *
 * Alur logika:
 *   - Minta izin kamera lewat `useCameraPermissions()`.
 *   - Saat QR dipindai, kunci scanner (`scanLockRef`) agar tidak terpanggil
 *     berkali-kali dalam satu waktu.
 *   - Cocokkan isi QR dengan `GYM_STATIC_QR_CODE` ("TRIGYM-CHECKIN").
 *   - Jika cocok, panggil `checkIn(currentMember.id)` lalu picu haptic feedback.
 */
import { Ionicons } from "@expo/vector-icons";
import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { FadeInView } from "@/components/ui/FadeInView";
import { PressableScale } from "@/components/ui/PressableScale";
import { Screen } from "@/components/ui/Screen";
import { GYM_STATIC_QR_CODE } from "@/const/gymConfig";
import { useGym } from "@/context/GymContext";
import { useTheme, useThemedStyles } from "@/context/ThemeContext";
import { createCommonStyles } from "@/styles/common_styles";
import { createStyles } from "@/styles/qr_styles";
import {
  triggerErrorHaptic,
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from "@/utils/haptics";

interface ScanResult {
  ok: boolean;
  text: string;
}

export default function QrScreen() {
  const router = useRouter();
  const s = useThemedStyles(createStyles);
  const common = useThemedStyles(createCommonStyles);
  const { colors } = useTheme();
  const { currentMember, myActiveVisit, checkIn } = useGym();

  // Hook izin kamera dari expo-camera
  const [permission, requestPermission] = useCameraPermissions();
  const isFocused = useIsFocused();

  // State UI scanner & hasil scan
  const [scanned, setScanned] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  // Ref sinkron untuk mencegah double-scan sebelum state React selesai update
  const scanLockRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset state scanner setiap kali layar kembali fokus (dan matikan timer/senter saat blur)
  useFocusEffect(
    useCallback(() => {
      scanLockRef.current = false;
      setScanned(false);
      setScanResult(null);
      return () => {
        if (redirectTimerRef.current) {
          clearTimeout(redirectTimerRef.current);
          redirectTimerRef.current = null;
        }
        setTorchOn(false);
      };
    }, []),
  );

  // Bersihkan timer redirect jika user keluar dari halaman lebih dulu
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  async function handleBarcodeScanned({ data }: BarcodeScanningResult) {
    if (scanLockRef.current) return;
    scanLockRef.current = true;
    setScanned(true);

    const qrValue = data.trim().replace(/^["']|["']$/g, "");

    // Validasi apakah QR yang dipindai adalah QR statis milik TriGym
    if (qrValue.toUpperCase() !== GYM_STATIC_QR_CODE) {
      await triggerErrorHaptic();
      setScanResult({
        ok: false,
        text: `QR tidak valid (terbaca: "${qrValue}"). Pastikan kamu memindai QR resmi TriGym.`,
      });
      return;
    }

    const result = await checkIn(currentMember.id);

    if (result === "ok") {
      await triggerSuccessHaptic();
      setScanResult({
        ok: true,
        text: "Check-in berhasil! Selamat berlatih.",
      });
      // Beri jeda singkat agar getaran & pesan sukses terasa sebelum kembali ke Home
      redirectTimerRef.current = setTimeout(() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/home");
        }
      }, 900);
    } else if (result === "already") {
      await triggerWarningHaptic();
      setScanResult({
        ok: false,
        text: "Kamu sudah check-in sebelumnya.",
      });
    } else if (result === "expired") {
      await triggerErrorHaptic();
      setScanResult({
        ok: false,
        text: "Membership sudah berakhir. Perpanjang dulu dari halaman home.",
      });
    } else if (result === "error") {
      await triggerErrorHaptic();
      setScanResult({
        ok: false,
        text: "Gagal menyimpan check-in ke database. Coba lagi.",
      });
    } else {
      await triggerErrorHaptic();
      setScanResult({
        ok: false,
        text: "Member tidak ditemukan.",
      });
    }
  }

  function handleResetScan() {
    triggerLightHaptic();
    scanLockRef.current = false;
    setScanned(false);
    setScanResult(null);
  }

  function handleToggleTorch() {
    triggerLightHaptic();
    setTorchOn((prev) => !prev);
  }

  return (
    <Screen>
      <FadeInView>
        <View style={common.card}>
          <View style={common.sectionHeader}>
            <Text style={common.sectionHeaderText}>SCAN QR GYM</Text>
          </View>

          <View style={s.qrBody}>
            <Text style={s.hint}>
              Arahkan kamera ke QR statis di pintu masuk gym untuk check-in
            </Text>

            {/* 1. Memeriksa izin kamera */}
            {!permission ? (
              <View style={s.permissionBox}>
                <ActivityIndicator size="large" color={colors.cta} />
                <Text style={s.permissionText}>Memeriksa izin kamera...</Text>
              </View>
            ) : !permission.granted ? (
              /* 2. Izin kamera belum diberikan */
              <View style={s.permissionBox}>
                <Ionicons
                  name="camera-outline"
                  size={44}
                  color={colors.textMuted}
                />
                <Text style={s.permissionText}>
                  TriGym membutuhkan akses kamera untuk memindai QR check-in
                  gym.
                </Text>
                <PressableScale
                  onPress={requestPermission}
                  style={common.primaryButton}
                >
                  <Text style={common.primaryButtonText}>IZINKAN KAMERA</Text>
                </PressableScale>
              </View>
            ) : isFocused ? (
              /* 3. Kamera aktif hanya saat layar fokus agar Android tidak membekukan scanner */
              <View style={s.cameraBox}>
                <CameraView
                  style={s.camera}
                  facing="back"
                  enableTorch={torchOn}
                  barcodeScannerSettings={{
                    barcodeTypes: ["qr"],
                  }}
                  onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                />
                <View pointerEvents="none" style={s.scanOverlay}>
                  <View style={s.scanGuide} />
                </View>
              </View>
            ) : (
              <View style={s.cameraBox} />
            )}

            <View style={s.memberInfoRow}>
              <Ionicons name="person-circle" size={18} color={colors.textSoft} />
              <Text style={s.name}>{currentMember.name}</Text>
              <Text style={s.code}>· {currentMember.code}</Text>
            </View>
          </View>

          {/* Pesan hasil scan */}
          {scanResult && (
            <View style={s.resultBox}>
              <Ionicons
                name={scanResult.ok ? "checkmark-circle" : "alert-circle"}
                size={20}
                color={scanResult.ok ? colors.mint : colors.warning}
              />
              <Text
                style={[
                  s.resultText,
                  { color: scanResult.ok ? colors.mint : colors.warning },
                ]}
              >
                {scanResult.text}
              </Text>
            </View>
          )}
        </View>
      </FadeInView>

      {/* Tombol aksi bawah */}
      <FadeInView delay={100}>
        <View style={common.buttonRow}>
          <PressableScale
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/home")
            }
            style={[common.secondaryButton, common.grow1]}
          >
            <Text style={common.secondaryButtonText}>KEMBALI</Text>
          </PressableScale>

          {permission?.granted && !scanned && (
            <PressableScale
              onPress={handleToggleTorch}
              style={[
                common.secondaryButton,
                common.grow1,
                s.torchButton,
                myActiveVisit !== null && common.disabled,
              ]}
              disabled={myActiveVisit !== null}
            >
              <Ionicons
                name={torchOn ? "flashlight" : "flashlight-outline"}
                size={16}
                color={colors.pillText}
              />
              <Text style={common.secondaryButtonText}>
                {torchOn ? "SENTER ON" : "SENTER"}
              </Text>
            </PressableScale>
          )}

          {scanned && !scanResult?.ok && (
            <PressableScale
              onPress={handleResetScan}
              style={[common.primaryButton, common.grow2]}
            >
              <Text style={common.primaryButtonText}>SCAN ULANG</Text>
            </PressableScale>
          )}
        </View>
      </FadeInView>
    </Screen>
  );
}
