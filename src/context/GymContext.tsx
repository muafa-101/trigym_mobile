/**
 * GymContext.tsx
 * ------------------------------------------------------------------
 * Menyimpan data gym yang dibagikan ke semua halaman dan terhubung
 * ke Supabase: `members`, `visits`, dan `membership_plans`.
 *
 * Jika koneksi Supabase gagal, data fallback ke seedData/gymConfig
 * agar aplikasi tetap bisa dibuka.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MEMBERSHIP_PLANS } from "@/const/gymConfig";
import { SEED_MEMBERS, SEED_VISITS } from "@/data/seedData";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/services/supabaseClient";
import {
  CheckInResult,
  Member,
  MembershipPlan,
  StreakInfo,
  Visit,
} from "@/types/gym";
import { getExtendedDate } from "@/utils/dateHelpers";
import { getMembershipStatus, isVisitActive } from "@/utils/gymHelpers";
import { getStreakInfo } from "@/utils/streak";

interface GymContextValue {
  members: Member[];
  visits: Visit[];
  plans: MembershipPlan[];
  currentMember: Member;
  myVisits: Visit[];
  myActiveVisit: Visit | null;
  activeVisits: Visit[];
  streak: StreakInfo;
  loading: boolean;
  refreshData: () => Promise<void>;
  getMember: (id: string) => Member | undefined;
  checkIn: (memberId: string) => Promise<CheckInResult>;
  checkOut: (memberId: string) => Promise<void>;
  extendMembership: (memberId: string, months: number) => Promise<boolean>;
}

const GymContext = createContext<GymContextValue | null>(null);

const mapMember = (row: {
  id: string;
  name: string;
  email: string;
  code: string;
  valid_until: string;
}): Member => ({
  id: row.id,
  name: row.name,
  email: row.email,
  code: row.code,
  validUntil: row.valid_until,
});

const mapVisit = (row: {
  id: string;
  member_id: string;
  check_in_at: string;
  check_out_at: string | null;
}): Visit => ({
  id: row.id,
  memberId: row.member_id,
  checkInAt: row.check_in_at,
  checkOutAt: row.check_out_at,
});

const mapPlan = (row: {
  id: string;
  months: number;
  label: string;
  price: number | string;
  note: string | null;
}): MembershipPlan => ({
  id: row.id,
  months: Number(row.months),
  label: row.label,
  price: Number(row.price),
  note: row.note ?? undefined,
});

export function GymProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();

  const [dbMembers, setDbMembers] = useState<Member[]>(SEED_MEMBERS);
  const [visits, setVisits] = useState<Visit[]>(SEED_VISITS);
  const [plans, setPlans] = useState<MembershipPlan[]>(MEMBERSHIP_PLANS);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const [membersRes, visitsRes, plansRes] = await Promise.all([
        supabase
          .from("members")
          .select("id, name, email, code, valid_until")
          .order("name", { ascending: true }),
        supabase
          .from("visits")
          .select("id, member_id, check_in_at, check_out_at")
          .order("check_in_at", { ascending: false }),
        supabase
          .from("membership_plans")
          .select("id, months, label, price, note")
          .eq("is_active", true)
          .order("months", { ascending: true }),
      ]);

      if (membersRes.error) {
        console.warn("Gagal memuat tabel members:", membersRes.error.message);
      } else if (membersRes.data) {
        setDbMembers(membersRes.data.map(mapMember));
      }

      if (visitsRes.error) {
        console.warn("Gagal memuat tabel visits:", visitsRes.error.message);
      } else if (visitsRes.data) {
        setVisits(visitsRes.data.map(mapVisit));
      }

      if (plansRes.error) {
        console.warn(
          "Gagal memuat tabel membership_plans:",
          plansRes.error.message
        );
      } else if (plansRes.data && plansRes.data.length > 0) {
        setPlans(plansRes.data.map(mapPlan));
      }
    } catch (err) {
      console.warn("Gagal terhubung ke Supabase:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    await fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) await fetchAll();
    };
    const id = setTimeout(() => void load(), 0);
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [fetchAll, profile?.id]);

  // Pastikan profile user yang sedang login selalu ada di daftar members
  // (berjaga-jaga saat user baru signup dan baris DB belum sempat termuat).
  const members = useMemo<Member[]>(() => {
    if (!profile) return dbMembers;
    if (dbMembers.some((m) => m.id === profile.id)) return dbMembers;
    return [
      {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        code: profile.code,
        validUntil: profile.validUntil,
      },
      ...dbMembers,
    ];
  }, [profile, dbMembers]);

  // "Jam" yang berdetak tiap menit untuk auto-checkout
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timerId = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timerId);
  }, []);

  /* ---------- currentMember: user yang sedang login ---------- */
  const currentMember = useMemo(() => {
    if (profile) {
      return (
        members.find((m) => m.id === profile.id) ?? {
          id: profile.id,
          name: profile.name,
          email: profile.email,
          code: profile.code,
          validUntil: profile.validUntil,
        }
      );
    }
    return members[0] ?? SEED_MEMBERS[0];
  }, [profile, members]);

  /* ---------- Data turunan ---------- */
  const activeVisits = useMemo(
    () => visits.filter((v) => isVisitActive(v, now)),
    [visits, now]
  );

  const myVisits = useMemo(
    () => visits.filter((v) => v.memberId === currentMember.id),
    [visits, currentMember.id]
  );

  const myActiveVisit =
    activeVisits.find((v) => v.memberId === currentMember.id) ?? null;

  const streak = useMemo(
    () => getStreakInfo(myVisits, now),
    [myVisits, now]
  );

  /* ---------- Aksi ---------- */
  const getMember = useCallback(
    (id: string) => members.find((m) => m.id === id),
    [members]
  );

  const checkIn = useCallback(
    async (memberId: string): Promise<CheckInResult> => {
      const member = members.find((m) => m.id === memberId);
      if (!member) return "unknown";

      const time = new Date();
      if (!getMembershipStatus(member.validUntil, time).isActive) {
        return "expired";
      }
      if (visits.some((v) => v.memberId === memberId && isVisitActive(v, time))) {
        return "already";
      }

      const { data, error } = await supabase
        .from("visits")
        .insert({
          id: `v-${time.getTime()}`,
          member_id: memberId,
          check_in_at: time.toISOString(),
          check_out_at: null,
        })
        .select("id, member_id, check_in_at, check_out_at")
        .single();

      if (error || !data) {
        console.warn("Gagal menyimpan check-in ke visits:", error?.message);
        return "error";
      }

      const newVisit = mapVisit(data);
      setVisits((prev) => [newVisit, ...prev]);
      return "ok";
    },
    [members, visits]
  );

  const checkOut = useCallback(
    async (memberId: string) => {
      const time = new Date();
      const activeIds = visits
        .filter((v) => v.memberId === memberId && isVisitActive(v, time))
        .map((v) => v.id);

      if (activeIds.length === 0) return;

      const checkOutIso = time.toISOString();
      const { data, error } = await supabase
        .from("visits")
        .update({ check_out_at: checkOutIso })
        .in("id", activeIds)
        .select("id");

      if (error || !data || data.length === 0) {
        console.warn("Gagal menyimpan check-out ke visits:", error?.message ?? "0 baris diperbarui");
        return;
      }

      const updatedIds = data.map((r) => r.id);
      setVisits((prev) =>
        prev.map((v) =>
          updatedIds.includes(v.id) ? { ...v, checkOutAt: checkOutIso } : v
        )
      );
    },
    [visits]
  );

  const extendMembership = useCallback(
    async (memberId: string, months: number): Promise<boolean> => {
      const target = members.find((m) => m.id === memberId);
      const baseDate = target
        ? target.validUntil
        : new Date().toISOString().split("T")[0];
      const newValidUntil = getExtendedDate(baseDate, months);

      const { data, error } = await supabase
        .from("members")
        .update({ valid_until: newValidUntil })
        .eq("id", memberId)
        .select("id, name, email, code, valid_until")
        .single();

      if (error || !data) {
        console.warn(
          "Gagal memperpanjang membership:",
          error?.message ?? "Data member tidak ditemukan atau diblokir RLS"
        );
        return false;
      }

      const updated = mapMember(data);
      setDbMembers((prev) =>
        prev.some((m) => m.id === updated.id)
          ? prev.map((m) => (m.id === updated.id ? updated : m))
          : [updated, ...prev]
      );
      return true;
    },
    [members]
  );

  const value = useMemo<GymContextValue>(
    () => ({
      members,
      visits,
      plans,
      currentMember,
      myVisits,
      myActiveVisit,
      activeVisits,
      streak,
      loading,
      refreshData,
      getMember,
      checkIn,
      checkOut,
      extendMembership,
    }),
    [
      members,
      visits,
      plans,
      currentMember,
      myVisits,
      myActiveVisit,
      activeVisits,
      streak,
      loading,
      refreshData,
      getMember,
      checkIn,
      checkOut,
      extendMembership,
    ]
  );

  return <GymContext.Provider value={value}>{children}</GymContext.Provider>;
}

/** Hook untuk membaca & mengubah data gym. */
export function useGym(): GymContextValue {
  const ctx = useContext(GymContext);
  if (!ctx) {
    throw new Error("useGym harus dipakai di dalam <GymProvider>");
  }
  return ctx;
}
