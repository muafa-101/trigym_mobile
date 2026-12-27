/**
 * perpanjang-qris.tsx  (halaman PEMBAYARAN QRIS, alamat "/perpanjang-qris")
 * ------------------------------------------------------------------
 * Alur mirip QR WhatsApp Web:
 *   1. Menampilkan QRIS dummy berisi URL konfirmasi (`url`) + nominal.
 *   2. Tombol "SIMPAN QR" menyimpan gambar QRIS sebagai PNG ke Galeri HP.
 *   3. Di belakang layar, halaman mendengarkan tabel `payments` Supabase
 *      secara real-time (Realtime + polling fallback tiap 3 detik).
 *   4. Saat HP ke-2 memindai QR & klik Bayar (atau tombol simulasi 1 HP
 *      ditekan), status berubah jadi `"success"` -> haptic sukses ->
 *      masa berlaku diperpanjang -> otomatis pindah ke `/perpanjang-sukses`.
 */
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library/legacy";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { FadeInView } from "@/components/ui/FadeInView";
import { PressableScale } from "@/components/ui/PressableScale";
import { Screen } from "@/components/ui/Screen";
import { useGym } from "@/context/GymContext";
import { useTheme, useThemedStyles } from "@/context/ThemeContext";
import {
  cancelPendingPayment,
  confirmPayment,
  getPaymentStatus,
} from "@/services/paymentService";
import { supabase } from "@/services/supabaseClient";
import { createCommonStyles } from "@/styles/common_styles";
import { createStyles } from "@/styles/perpanjang_styles";
import { formatRupiah } from "@/utils/gymHelpers";
import { triggerErrorHaptic, triggerLightHaptic, triggerSuccessHaptic } from "@/utils/haptics";

const QR_EXPIRE_SECONDS = 15 * 60;

interface QrCodeSvgRef {
  toDataURL: (callback: (data: string) => void) => void;
}

function formatCountdown(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function PerpanjangQrisScreen() {
  const router = useRouter();
  const s = useThemedStyles(createStyles);
  const common = useThemedStyles(createCommonStyles);
  const { colors } = useTheme();
  const { currentMember, extendMembership } = useGym();

  const { tx, url, planLabel, months, amount } = useLocalSearchParams<{
    tx?: string;
    url?: string;
    planLabel?: string;
    months?: string;
    amount?: string;
  }>();

  const transactionId = tx ?? "";
  const qrisUrl = url ?? "";
  const planMonths = Number(months ?? "1");
  const planAmount = Number(amount ?? "0");

  const [secondsLeft, setSecondsLeft] = useState(QR_EXPIRE_SECONDS);
  const [savingQr, setSavingQr] = useState(false);
  const [confirmingDemo, setConfirmingDemo] = useState(false);
  const [processingSuccess, setProcessingSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const qrRef = useRef<QrCodeSvgRef | null>(null);
  const handledRef = useRef(false);

  const completePayment = useCallback(async () => {
    if (handledRef.current) return;
    handledRef.current = true;
    setProcessingSuccess(true);

    const extended = await extendMembership(currentMember.id, planMonths);
    if (!extended) {
      handledRef.current = false;
      setProcessingSuccess(false);
      await triggerErrorHaptic();
      setErrorMsg(
        "Pembayaran terdeteksi, tetapi gagal memperbarui masa berlaku. Hubungi admin.",
      );
      return;
    }

    await triggerSuccessHaptic();
    router.replace({
      pathname: "/perpanjang-sukses",
      params: { plan: planLabel ?? `${planMonths} Bulan` },
    });
  }, [currentMember.id, extendMembership, planLabel, planMonths, router]);

  // Countdown 15 menit
  useEffect(() => {
    if (secondsLeft <= 0 || processingSuccess) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, processingSuccess]);

  // Deteksi pembayaran otomatis: Supabase Realtime + Polling fallback tiap 3 detik
  useEffect(() => {
    if (!transactionId) return;

    const channel = supabase
      .channel(`payment-watch-${transactionId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "payments",
          filter: `transaction_id=eq.${transactionId}`,
        },
        (payload) => {
          const nextStatus = (payload.new as { status?: string } | null)?.status;
          if (nextStatus === "success") {
            completePayment();
          }
        },
      )
      .subscribe();

    const pollId = setInterval(async () => {
      if (handledRef.current) return;
      const status = await getPaymentStatus(transactionId);
      if (status === "success") {
        completePayment();
      }
    }, 3000);

    return () => {
      clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [transactionId, completePayment]);

  async function handleSaveQr() {
    if (!qrRef.current || savingQr) return;
    setSavingQr(true);
    await triggerLightHaptic();

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Izin Galeri Diperlukan",
          "Izinkan TriGym menyimpan gambar QRIS ke galeri HP kamu.",
        );
        setSavingQr(false);
        return;
      }

      const base64Data = await new Promise<string>((resolve) => {
        qrRef.current?.toDataURL((data) => resolve(data));
      });

      const fileUri = `${FileSystem.cacheDirectory}trigym-qris-${Date.now()}.png`;
      await FileSystem.writeAsStringAsync(fileUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      await MediaLibrary.saveToLibraryAsync(fileUri);
      await triggerSuccessHaptic();
      Alert.alert(
        "QRIS Tersimpan",
        "Gambar QRIS berhasil disimpan ke galeri HP kamu.",
      );
    } catch {
      await triggerErrorHaptic();
      Alert.alert("Gagal Menyimpan", "Tidak dapat menyimpan gambar QR ke galeri.");
    } finally {
      setSavingQr(false);
    }
  }

  async function handleDemoPay() {
    if (!transactionId || confirmingDemo || processingSuccess) return;
    setConfirmingDemo(true);
    setErrorMsg(null);
    await triggerLightHaptic();

    try {
      const res = await confirmPayment(transactionId);
      if (!res.success) {
        await triggerErrorHaptic();
        setErrorMsg(res.message ?? "Gagal menyimulasikan pembayaran.");
        return;
      }

      await completePayment();
    } catch {
      await triggerErrorHaptic();
      setErrorMsg("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setConfirmingDemo(false);
    }
  }

  async function handleCancel() {
    await triggerLightHaptic();
    if (transactionId && !handledRef.current) {
      await cancelPendingPayment(transactionId);
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  }

  const isExpired = secondsLeft <= 0 && !processingSuccess;

  return (
    <Screen>
      <FadeInView>
        <View style={common.card}>
          <View style={common.sectionHeader}>
            <Text style={common.sectionHeaderText}>PEMBAYARAN QRIS</Text>
          </View>

          <View style={s.qrisBody}>
            <Text style={s.qrisMerchant}>QRIS TriGym Indonesia</Text>
            <Text style={s.qrisAmount}>{formatRupiah(planAmount)}</Text>
            <Text style={s.qrisSub}>
              Paket {planLabel ?? `${planMonths} Bulan`} • Pindai QR di bawah
              memakai kamera HP ke-2 atau simpan ke galeri.
            </Text>

            <View style={s.qrisFrame}>
              {qrisUrl ? (
                <QRCode
                  value={qrisUrl}
                  size={210}
                  backgroundColor="#FFFFFF"
                  color="#0F172A"
                  getRef={(ref) => {
                    qrRef.current = ref as QrCodeSvgRef | null;
                  }}
                />
              ) : (
                <ActivityIndicator color={colors.cta} />
              )}
            </View>

            <Text style={s.qrisTxId}>ID: {transactionId || "-"}</Text>

            <Text style={s.qrisTimer}>
              {isExpired
                ? "QR Kedaluwarsa — silakan ulangi"
                : `Berlaku selama ${formatCountdown(secondsLeft)}`}
            </Text>

            <View style={s.qrisStatusBox}>
              {processingSuccess ? (
                <>
                  <Ionicons name="checkmark-circle" size={18} color={colors.mint} />
                  <Text style={[s.qrisStatusText, { color: colors.mint }]}>
                    Pembayaran terdeteksi! Mengaktifkan paket...
                  </Text>
                </>
              ) : (
                <>
                  <ActivityIndicator size="small" color={colors.cta} />
                  <Text style={s.qrisStatusText}>
                    Menunggu pembayaran dikonfirmasi...
                  </Text>
                </>
              )}
            </View>
          </View>

          {errorMsg && <Text style={common.note}>{errorMsg}</Text>}
        </View>
      </FadeInView>

      {/* ---------- Tombol Simpan QR & Batal ---------- */}
      <FadeInView delay={90}>
        <View style={common.buttonRow}>
          <PressableScale
            onPress={handleCancel}
            disabled={processingSuccess}
            style={[
              common.secondaryButton,
              common.grow1,
              processingSuccess && common.disabled,
            ]}
          >
            <Text style={common.secondaryButtonText}>BATAL</Text>
          </PressableScale>

          <PressableScale
            onPress={handleSaveQr}
            disabled={savingQr || !qrisUrl}
            style={[
              common.primaryButton,
              common.grow2,
              (savingQr || !qrisUrl) && common.disabled,
            ]}
          >
            {savingQr ? (
              <ActivityIndicator color={colors.ctaText} size="small" />
            ) : (
              <Text style={common.primaryButtonText}>SIMPAN QR KE GALERI</Text>
            )}
          </PressableScale>
        </View>
      </FadeInView>

      {/* ---------- Cadangan jika presentasi hanya pakai 1 HP ---------- */}
      <FadeInView delay={150}>
        <View style={s.qrisDemoBox}>
          <Text style={s.qrisDemoTitle}>CADANGAN DEMO (1 HP)</Text>
          <Text style={s.qrisDemoText}>
            Jika HP ke-2 tidak tersedia saat presentasi, tekan tombol di bawah
            untuk menyimulasikan QR telah dipindai & dibayar.
          </Text>
          <PressableScale
            onPress={handleDemoPay}
            disabled={confirmingDemo || processingSuccess || isExpired}
            style={[
              common.secondaryButton,
              (confirmingDemo || processingSuccess || isExpired) &&
                common.disabled,
            ]}
          >
            {confirmingDemo ? (
              <ActivityIndicator color={colors.pillText} size="small" />
            ) : (
              <Text style={common.secondaryButtonText}>
                SIMULASI SUDAH BAYAR
              </Text>
            )}
          </PressableScale>
        </View>
      </FadeInView>
    </Screen>
  );
}
