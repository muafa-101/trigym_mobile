
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { triggerSuccessHaptic } from "@/utils/haptics";

export default function DemoPage() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function handleTestHaptic() {
    await triggerSuccessHaptic();
    setStatus("Haptic aktif! HP bergetar.");
  }

  async function handleToggleCamera() {
    if (cameraOpen) {
      setCameraOpen(false);
      setStatus("Kamera ditutup.");
      return;
    }

    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setStatus("Izin kamera ditolak.");
        return;
      }
    }

    setCameraOpen(true);
    setStatus("Kamera aktif.");
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Demo Device Access</Text>

      <Pressable style={styles.button} onPress={handleTestHaptic}>
        <Text style={styles.buttonText}>Tes Haptic (Getar)</Text>
      </Pressable>

      <Pressable style={styles.button} onPress={handleToggleCamera}>
        <Text style={styles.buttonText}>
          {cameraOpen ? "Tutup Kamera" : "Tes Buka Kamera"}
        </Text>
      </Pressable>

      {status && <Text style={styles.status}>{status}</Text>}

      {cameraOpen && (
        <View style={styles.cameraWrap}>
          <CameraView style={styles.camera} facing="back" />
        </View>
      )}

      <Pressable
        style={styles.backButton}
        onPress={() => router.replace("/login")}
      >
        <Text style={styles.backText}>Kembali ke Login</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 24,
    justifyContent: "center",
    gap: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
    marginBottom: 8,
  },
  button: {
    backgroundColor: "#111827",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  status: {
    textAlign: "center",
    color: "#374151",
    fontSize: 13,
  },
  cameraWrap: {
    width: "100%",
    height: 260,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000000",
  },
  camera: {
    flex: 1,
  },
  backButton: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  backText: {
    color: "#4B5563",
    fontSize: 14,
    fontWeight: "600",
  },
});
