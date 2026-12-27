/**
 * _layout.tsx  (layout ROOT aplikasi)
 * ------------------------------------------------------------------
 * File ini membungkus SEMUA halaman di folder app/. Di sini kita:
 *   1. Memasang "penyedia data" (Provider) supaya tema & data gym bisa
 *      dibaca semua halaman.
 *   2. Mendaftarkan semua halaman di <Stack> beserta judul headernya.
 *   3. Memasang tombol dark mode di header (muncul di semua halaman).
 *
 * Latar belakang (gambar) diurus oleh komponen Screen di tiap halaman.
 *
 * Nama file di folder app/ = alamat halamannya:
 *   index.tsx             -> "/"                    pilih peran
 *   home.tsx              -> "/home"                dashboard member
 *   qr.tsx                -> "/qr"                  QR check-in
 *   histori.tsx           -> "/histori"             riwayat + streak
 *   perpanjang.tsx        -> "/perpanjang"          pilih paket + bayar
 *   perpanjang-sukses.tsx -> "/perpanjang-sukses"   konfirmasi
 *   admin/index.tsx       -> "/admin"               dashboard admin
 *   admin/scan.tsx        -> "/admin/scan"          check-in member
 *   admin/members.tsx     -> "/admin/members"       daftar member
 */
import {Stack, useRouter, useSegments} from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { ThemeToggleButton } from "@/components/ui/ThemeToggleButton";
import { GymProvider, useGym } from "@/context/GymContext";
import {AuthProvider, useAuth} from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import {
    dismissCheckInNotification,
    showCheckInNotification,
} from "@/notifications/checkInNotification";
import { configureNotificationHandler } from "@/notifications/notificationConfig";
import { useNotificationListeners } from "@/notifications/notificationListeners";
import {ActivityIndicator, View} from "react-native";

// Konfigurasi handler notifikasi foreground sekali saat aplikasi dimuat
configureNotificationHandler();

/**
 * Komponen non-visual untuk:
 *   1. Mendengarkan notifikasi masuk & tap notifikasi (in-app routing).
 *   2. Mensinkronkan notifikasi statis check-in dengan status `myActiveVisit`.
 */
function NotificationBridge() {
    useNotificationListeners();
    const { myActiveVisit, currentMember } = useGym();

    useEffect(() => {
        if (myActiveVisit) {
            showCheckInNotification(
                myActiveVisit.checkInAt,
                currentMember.name,
            ).catch((err) => {
                console.warn("Gagal menampilkan notifikasi check-in:", err);
            });
        } else {
            dismissCheckInNotification().catch(() => {});
        }
    }, [myActiveVisit, currentMember.name]);

    return null;
}

/**
 * Stack dipisah jadi komponen sendiri karena ia perlu membaca warna
 * tema (useTheme), sedangkan useTheme hanya boleh dipakai DI DALAM
 * ThemeProvider.
 */

const PUBLIC_ROUTES = new Set(["login", "signup"]);

function ThemedStack() {
    const { colors, isDark } = useTheme();
    const { session, profile, profileLoading, demoRole, loading } = useAuth();
    const router = useRouter();
    const segments = useSegments();

    const hasAccess = Boolean(session) || demoRole !== null;
    const isAdmin = session ? profile?.role === "admin" : demoRole === "admin";
    const waitingForProfile = Boolean(session) && (profileLoading || !profile);

    useEffect(() => {
        if (loading || waitingForProfile) return;

        const currentRoute = segments[0] ?? "index";
        const isPublicRoute = PUBLIC_ROUTES.has(currentRoute);

        if (!hasAccess && !isPublicRoute) {
            router.replace("/login");
        } else if (hasAccess && isPublicRoute) {
            router.replace(isAdmin ? "/admin" : "/home");
        }
    }, [loading, waitingForProfile, hasAccess, isAdmin, segments, router]);

    if (loading || waitingForProfile) {
        return (
            <View
                style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: colors.background,
                }}
            >
                <StatusBar style={isDark ? "light" : "dark"} />
                <ActivityIndicator size="large" color={colors.headerText} />
            </View>
        );
    }

    return (
        <>
            {/* Listener notifikasi & sinkronisasi notifikasi statis check-in */}
            {hasAccess && <NotificationBridge />}

            {/* Warna ikon baterai/jam di status bar HP */}
            <StatusBar style={isDark ? "light" : "dark"} />

            <Stack
                activityEnabled={false}
                screenOptions={{
                    headerStyle: { backgroundColor: colors.headerBackground },
                    headerTintColor: colors.headerText,
                    headerTitleStyle: { color: colors.headerText },
                    headerShadowVisible: false,
                    headerRight: () => <ThemeToggleButton />,
                    contentStyle: { backgroundColor: colors.background },
                    freezeOnBlur: false,
                }}
            >
                {/* Halaman publik */}
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Protected guard={!hasAccess}>
                    <Stack.Screen
                        name="login"
                        options={{
                            title: "TRIGYM",
                            headerShown: false,
                        }}
                    />
                    <Stack.Screen
                        name="signup"
                        options={{
                            title: "Daftar Akun",
                            headerShown: false,
                        }}
                    />
                </Stack.Protected>

                {/* Halaman terproteksi (login atau mode demo) */}
                <Stack.Protected guard={hasAccess}>
                    <Stack.Screen
                        name="home"
                        options={{
                            title: "HOME",
                            headerBackVisible: false,
                            gestureEnabled: false,
                        }}
                    />
                    <Stack.Screen name="qr" options={{ title: "QR Member" }} />
                    <Stack.Screen name="histori" options={{ title: "Riwayat & Streak" }} />
                    <Stack.Screen
                        name="perpanjang"
                        options={{ title: "Perpanjang Membership" }}
                    />
                    <Stack.Screen
                        name="perpanjang-qris"
                        options={{ title: "Pembayaran QRIS" }}
                    />
                    <Stack.Screen
                        name="perpanjang-sukses"
                        options={{
                            title: "Berhasil",
                            headerBackVisible: false,
                            gestureEnabled: false,
                        }}
                    />

                    {/* Halaman admin (folder app/admin/) */}
                    <Stack.Screen
                        name="admin/index"
                        options={{
                            title: "ADMIN",
                            headerBackVisible: false,
                            gestureEnabled: false,
                        }}
                    />
                    <Stack.Screen
                        name="admin/scan"
                        options={{ title: "Check-in Member" }}
                    />
                    <Stack.Screen
                        name="admin/members"
                        options={{ title: "Daftar Member" }}
                    />
                </Stack.Protected>
            </Stack>
        </>
    );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GymProvider>
          <ThemedStack />
        </GymProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
