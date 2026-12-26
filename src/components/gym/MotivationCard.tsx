/**
 * MotivationCard.tsx
 * ------------------------------------------------------------------
 * Kartu kutipan motivasi gym yang muncul di halaman HOME member.
 *
 * Kartu ini menampilkan hasil fetch dari quoteService melalui
 * hook useMotivationQuote. Ketika data dimuat, tombol "KUTIPAN BARU"
 * memicu refresh() untuk mengambil kutipan berikutnya dari API.
 *
 * Label sumber (🌐 Online / 📱 Offline) memudahkan saat demo:
 *   - 🌐 Online  = data berhasil diambil dari internet (API quotable.io)
 *   - 📱 Offline = fallback lokal dipakai karena tidak ada koneksi
 */
import { PressableScale } from "@/components/ui/PressableScale";
import { ThemeColors } from "@/const/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMotivationQuote } from "@/hooks/useMotivationQuote";
import {
  disableMotivationNotifications,
  enableMotivationNotifications,
  isMotivationNotifEnabled,
} from "@/notifications/motivationNotification";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";

export const MotivationCard: React.FC = () => {
  const { colors } = useTheme();
  const s = createStyles(colors);
  const { quote, loading, refresh } = useMotivationQuote();
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);

  useEffect(() => {
    let active = true;
    isMotivationNotifEnabled().then((enabled) => {
      if (active) setNotifEnabled(enabled);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleNotif = async () => {
    if (notifBusy) return;
    setNotifBusy(true);
    try {
      if (notifEnabled) {
        await disableMotivationNotifications();
        setNotifEnabled(false);
        Alert.alert(
          "Notifikasi Dinonaktifkan",
          "Pengingat motivasi harian pukul 07.00 & 09.30 telah dimatikan.",
        );
      } else {
        const res = await enableMotivationNotifications();
        if (res.ok) {
          setNotifEnabled(true);
          Alert.alert(
            "Notifikasi Diaktifkan",
            "Kutipan motivasi akan muncul otomatis setiap hari pukul 07.00 dan 09.30 pagi.",
          );
        } else {
          Alert.alert(
            "Tidak Bisa Mengaktifkan",
            res.reason ?? "Gagal menjadwalkan notifikasi motivasi.",
          );
        }
      }
    } finally {
      setNotifBusy(false);
    }
  };

  return (
    <View style={s.card}>
      {/* Header kartu */}
      <View style={s.header}>
        <Text style={s.headerText}>💪 MOTIVASI HARI INI</Text>
      </View>

      {/* Isi: loading spinner / teks kutipan */}
      <View style={s.body}>
        {loading ? (
          <ActivityIndicator color={colors.textSoft} />
        ) : quote ? (
          <>
            {/* Teks kutipan – dari Interface MotivationQuote.text */}
            <Text style={s.quoteText}>{`"${quote.text}"`}</Text>

            {/* Nama tokoh – dari Interface MotivationQuote.author */}
            <Text style={s.authorText}>— {quote.author}</Text>

            {/* Label sumber: tampilkan apakah dari API atau fallback */}
            <Text style={s.sourceLabel}>
              {quote.source === "api" ? "🌐 Online" : "📱 Offline"}
            </Text>
          </>
        ) : (
          <Text style={s.quoteText}>Gagal memuat kutipan.</Text>
        )}
      </View>

      {/* Tombol refresh – panggil ulang fetchMotivationQuote() */}
      <PressableScale onPress={refresh} disabled={loading} style={s.refreshBtn}>
        <Text style={s.refreshText}>
          {loading ? "Memuat..." : "KUTIPAN BARU"}
        </Text>
      </PressableScale>

      {/* Tombol toggle notifikasi motivasi harian (07.00 & 11.00) */}
      <PressableScale
        onPress={handleToggleNotif}
        disabled={notifBusy}
        style={[s.notifBtn, notifEnabled ? s.notifBtnOn : s.notifBtnOff]}
      >
        <Text style={s.notifBtnText}>
          {notifBusy
            ? "Menyimpan..."
            : notifEnabled
              ? "🔔 NOTIF MOTIVASI: AKTIF (07.00 & 09.30)"
              : "🔕 AKTIFKAN NOTIF MOTIVASI (07.00 & 09.30)"}
        </Text>
      </PressableScale>
    </View>
  );
};

/* ------------------------------------------------------------------ */
/* Gaya – inline di file ini karena hanya dipakai MotivationCard      */
/* ------------------------------------------------------------------ */
function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: c.primary,
      borderRadius: 16,
      padding: 10,
      gap: 8,
    },
    header: {
      backgroundColor: c.navy,
      borderRadius: 10,
      paddingVertical: 12,
      alignItems: "center",
    },
    headerText: {
      color: c.textSoft,
      fontSize: 14,
      fontWeight: "700",
      letterSpacing: 0.5,
    },
    body: {
      backgroundColor: c.deep,
      borderRadius: 12,
      padding: 14,
      gap: 6,
      minHeight: 80,
      alignItems: "center",
      justifyContent: "center",
    },
    quoteText: {
      color: c.text,
      fontSize: 13,
      fontStyle: "italic",
      textAlign: "center",
      lineHeight: 20,
    },
    authorText: {
      color: c.textMuted,
      fontSize: 11,
      fontWeight: "600",
      textAlign: "right",
      alignSelf: "flex-end",
    },
    sourceLabel: {
      color: c.textMuted,
      fontSize: 10,
      textAlign: "right",
      alignSelf: "flex-end",
    },
    refreshBtn: {
      backgroundColor: c.cta,
      borderRadius: 12,
      paddingVertical: 10,
      alignItems: "center",
    },
    refreshText: {
      color: c.ctaText,
      fontSize: 13,
      fontWeight: "800",
    },
    notifBtn: {
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 10,
      alignItems: "center",
    },
    notifBtnOn: {
      backgroundColor: c.deep,
      borderWidth: 1,
      borderColor: c.mint,
    },
    notifBtnOff: {
      backgroundColor: c.navy,
    },
    notifBtnText: {
      color: c.textSoft,
      fontSize: 11,
      fontWeight: "700",
      textAlign: "center",
    },
  });
}
