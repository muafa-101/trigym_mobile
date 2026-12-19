// src/context/AuthContext.tsx
// -------------------------------------------------------------------
// Global authentication context.
// Menggunakan Supabase Auth: email/password signIn, signUp, signOut.
// Juga menyediakan data `user` (Supabase Auth User) dan `profile`
// (data tambahan member dari tabel `members` di Supabase).
//
// Tabel `members` di Supabase punya kolom:
//   id          text  PRIMARY KEY
//   user_id     uuid  REFERENCES auth.users(id)
//   name        text
//   email       text
//   code        text  (nomor member)
//   valid_until date  (masa berlaku membership, format "YYYY-MM-DD")
//   role        text  ("member" | "admin")
//
// Kalau tabel belum ada / error jaringan, app tetap jalan dengan
// fallback data dari Supabase Auth user metadata.
// -------------------------------------------------------------------

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { supabase } from "@/services/supabaseClient";
import type { Session, User, AuthError } from "@supabase/supabase-js";

/** Data profil tambahan dari tabel `profiles`. */
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  code: string;         // nomor member
  validUntil: string;   // "YYYY-MM-DD"
  role: "member" | "admin";
}

interface AuthContextValue {
  /** Supabase Auth session (null = belum login) */
  session: Session | null;
  /** Supabase Auth user object */
  user: User | null;
  /** Profil member dari tabel profiles (null = belum dimuat / belum login) */
  profile: UserProfile | null;
  /** Mode demo tanpa login Supabase ("member" | "admin" | null) */
  demoRole: "member" | "admin" | null;
  /** True selama auth state pertama kali dimuat */
  loading: boolean;
  /** True selama profil sedang di-fetch dari Supabase */
  profileLoading: boolean;
  /** Masuk mode demo tanpa login Supabase */
  enterDemo: (role: "member" | "admin") => void;
  /** Login dengan email & password */
  signIn: (email: string, password: string) => Promise<AuthError | null>;
  /** Daftar akun baru: buat auth user + baris di tabel profiles */
  signUp: (
    email: string,
    password: string,
    name: string
  ) => Promise<{ error: AuthError | null; needsConfirmation: boolean }>;
  /** Logout (juga keluar dari mode demo) */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Buat kode member acak 8 digit */
function generateMemberCode(): string {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [demoRole, setDemoRole] = useState<"member" | "admin" | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  /* ---- Fetch profil dari tabel members ---- */
  const fetchProfile = useCallback(async (userId: string, userEmail: string, userName?: string) => {
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from("members")
        .select("id, user_id, name, email, code, valid_until, role")
        .or(`user_id.eq.${userId},id.eq.${userId}`)
        .maybeSingle();

      if (error || !data) {
        const fallback: UserProfile = {
          id: userId,
          name: userName || userEmail.split("@")[0],
          email: userEmail,
          code: generateMemberCode(),
          validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0],
          role: "member",
        };
        setProfile(fallback);
      } else {
        setProfile({
          id: data.id,
          name: data.name ?? (userName || userEmail.split("@")[0]),
          email: data.email ?? userEmail,
          code: data.code ?? generateMemberCode(),
          validUntil: data.valid_until ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0],
          role: (data.role as "member" | "admin") ?? "member",
        });
      }
    } catch {
      setProfile({
        id: userId,
        name: userName || userEmail.split("@")[0],
        email: userEmail,
        code: generateMemberCode(),
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
        role: "member",
      });
    } finally {
      setProfileLoading(false);
    }
  }, []);

  /* ---- Listener auth state ---- */
  // Jangan await query Supabase di dalam onAuthStateChange (bisa deadlock di supabase-js v2).
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (!newSession?.user) setProfile(null);
      }
    );

    supabase.auth.getSession().then(({ data: { session: current } }) => {
      setSession(current);
      setUser(current?.user ?? null);
      if (!current?.user) setProfile(null);
      setLoading(false);
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  /* ---- Fetch profil setiap kali user login/ganti ---- */
  useEffect(() => {
    if (!user) return;
    let active = true;
    const id = setTimeout(() => {
      if (!active) return;
      void fetchProfile(
        user.id,
        user.email ?? "",
        user.user_metadata?.name as string | undefined
      );
    }, 0);
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [user, fetchProfile]);

  /* ---- enterDemo ---- */
  const enterDemo = useCallback((role: "member" | "admin") => {
    setDemoRole(role);
  }, []);

  /* ---- signIn ---- */
  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) setDemoRole(null);
    return error;
  }, []);

  /* ---- signUp ---- */
  const signUp = useCallback(
    async (email: string, password: string, name: string) => {
      const memberCode = generateMemberCode();
      const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]; // 30 hari trial

      // 1. Buat akun di Supabase Auth
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name }, // disimpan di user_metadata
        },
      });

      if (error) return { error, needsConfirmation: false };

      const userId = data.user?.id;

      // 2. Pastikan baris member ada di tabel members (fallback jika trigger belum aktif)
      if (userId) {
        await supabase.from("members").upsert(
          {
            id: userId,
            user_id: userId,
            name,
            email,
            code: memberCode,
            valid_until: validUntil,
            role: "member",
          },
          { onConflict: "email", ignoreDuplicates: true }
        );
      }

      // Supabase kadang memerlukan konfirmasi email.
      // Kalau session langsung ada = auto-confirm aktif, tidak perlu konfirmasi.
      const needsConfirmation = !data.session;
      return { error: null, needsConfirmation };
    },
    []
  );

  /* ---- signOut ---- */
  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("Gagal signOut di server, menghapus sesi lokal:", err);
    } finally {
      // Pastikan state lokal selalu bersih agar tidak nyangkut saat logout.
      setSession(null);
      setUser(null);
      setProfile(null);
      setDemoRole(null);
    }
  }, []);

  const value: AuthContextValue = {
    session,
    user,
    profile,
    demoRole,
    loading,
    profileLoading,
    enterDemo,
    signIn,
    signUp,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

/** Hook untuk mengakses auth context. Harus di dalam AuthProvider. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
