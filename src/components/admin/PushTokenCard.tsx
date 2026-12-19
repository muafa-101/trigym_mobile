/**
 * PushTokenCard.tsx
 * ------------------------------------------------------------------
 * Kartu di Dashboard Admin untuk:
 *   1. Membuat (generate) Expo Push Token perangkat ini.
 *   2. Menyalin token ke clipboard untuk dites di web Expo Push Tool:
 *      https://expo.dev/notifications
 *   3. Menyalin contoh JSON payload pengumuman gym (barang hilang /
 *      perbaikan alat) agar demo remote push cepat & rapi.
 */
import * as Clipboard from "expo-clipboard";
import React, { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { PressableScale } from "@/components/ui/PressableScale";
import { ThemeColors } from "@/const/theme";
import { useTheme } from "@/context/ThemeContext";
import {
  PushTokenResult,
  registerForPushTokenAsync,
  SAMPLE_REMOTE_PAYLOADS,
} from "@/notifications/pushTokenService";

export const PushTokenCard: React.FC = () => {
  const { colors } = useTheme();
  const s = createStyles(colors);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PushTokenResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setCopiedKey(null);
    try {
      const res = await registerForPushTokenAsync();
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, key: string, label: string) => {
    await Clipboard.setStringAsync(text);
    setCopiedKey(key);
    Alert.alert("Berhasil disalin", `${label} sudah disalin ke clipboard.`);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  return (
    <View style={s.card}>
      <View style={s.header}>
        <Text style={s.headerText}>📡 REMOTE PUSH & TOKEN (ADMIN)</Text>
      </View>

      <Text style={s.desc}>
        Generate Expo Push Token perangkat ini untuk mengirim pengumuman khusus
        gym (barang hilang / perbaikan alat) melalui expo.dev/notifications.
      </Text>

      <PressableScale
        onPress={handleGenerate}
        disabled={loading}
        style={s.primaryBtn}
      >
        {loading ? (
          <ActivityIndicator color={colors.ctaText} />
        ) : (
          <Text style={s.primaryBtnText}>
            {result?.token ? "GENERATE ULANG TOKEN" : "GENERATE PUSH TOKEN"}
          </Text>
        )}
      </PressableScale>

      {result?.token && (
        <View style={s.tokenBox}>
          <Text style={s.tokenLabel}>Expo Push Token:</Text>
          <Text selectable style={s.tokenValue}>
            {result.token}
          </Text>
          <PressableScale
            onPress={() => handleCopy(result.token!, "token", "Push token")}
            style={s.copyBtn}
          >
            <Text style={s.copyBtnText}>
              {copiedKey === "token" ? "✓ TERSALIN" : "SALIN TOKEN"}
            </Text>
          </PressableScale>
        </View>
      )}

      {result?.error && (
        <View style={s.errorBox}>
          <Text style={s.errorText}>{result.error}</Text>
        </View>
      )}

      <View style={s.samplesWrap}>
        <Text style={s.samplesTitle}>Contoh Payload Pengumuman Gym:</Text>
        {SAMPLE_REMOTE_PAYLOADS.map((sample) => {
          const jsonData = JSON.stringify(sample.data);
          const key = sample.label;
          return (
            <View key={sample.label} style={s.sampleRow}>
              <View style={s.sampleTextWrap}>
                <Text style={s.sampleLabel}>{sample.label}</Text>
                <Text style={s.sampleBody} numberOfLines={2}>
                  {sample.title} — {sample.body}
                </Text>
                <Text style={s.sampleJson} numberOfLines={1}>
                  data: {jsonData}
                </Text>
              </View>
              <PressableScale
                onPress={() =>
                  handleCopy(jsonData, key, `JSON data "${sample.label}"`)
                }
                style={s.sampleCopyBtn}
              >
                <Text style={s.sampleCopyText}>
                  {copiedKey === key ? "✓" : "SALIN JSON"}
                </Text>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
};

function createStyles(c: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: c.primary,
      borderRadius: 16,
      padding: 12,
      gap: 10,
    },
    header: {
      backgroundColor: c.navy,
      borderRadius: 10,
      paddingVertical: 10,
      alignItems: "center",
    },
    headerText: {
      color: c.textSoft,
      fontSize: 13,
      fontWeight: "700",
      letterSpacing: 0.5,
    },
    desc: {
      color: c.textMuted,
      fontSize: 12,
      lineHeight: 18,
    },
    primaryBtn: {
      backgroundColor: c.cta,
      borderRadius: 12,
      paddingVertical: 11,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryBtnText: {
      color: c.ctaText,
      fontSize: 13,
      fontWeight: "800",
    },
    tokenBox: {
      backgroundColor: c.deep,
      borderRadius: 12,
      padding: 10,
      gap: 6,
    },
    tokenLabel: {
      color: c.textMuted,
      fontSize: 11,
      fontWeight: "700",
    },
    tokenValue: {
      color: c.mint,
      fontSize: 11,
      fontFamily: "monospace",
    },
    copyBtn: {
      backgroundColor: c.pillBackground,
      borderRadius: 8,
      paddingVertical: 8,
      alignItems: "center",
      marginTop: 2,
    },
    copyBtnText: {
      color: c.pillText,
      fontSize: 12,
      fontWeight: "800",
    },
    errorBox: {
      backgroundColor: "rgba(255, 92, 92, 0.2)",
      borderRadius: 10,
      padding: 10,
    },
    errorText: {
      color: c.white,
      fontSize: 12,
      lineHeight: 17,
    },
    samplesWrap: {
      gap: 6,
      marginTop: 2,
    },
    samplesTitle: {
      color: c.textSoft,
      fontSize: 12,
      fontWeight: "700",
    },
    sampleRow: {
      backgroundColor: c.deep,
      borderRadius: 10,
      padding: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    sampleTextWrap: {
      flex: 1,
      gap: 2,
    },
    sampleLabel: {
      color: c.text,
      fontSize: 12,
      fontWeight: "700",
    },
    sampleBody: {
      color: c.textMuted,
      fontSize: 11,
    },
    sampleJson: {
      color: c.mint,
      fontSize: 10,
      fontFamily: "monospace",
    },
    sampleCopyBtn: {
      backgroundColor: c.pillBackground,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    sampleCopyText: {
      color: c.pillText,
      fontSize: 10,
      fontWeight: "800",
    },
  });
}
