/**
 * useGymCrowd.ts
 * ------------------------------------------------------------------
 * Hook: jumlah orang yang sedang check-in di gym + status keramaiannya.
 * Dipakai di dashboard member dan dashboard admin, jadi angkanya
 * selalu sama di dua sisi dan langsung dari data `activeVisits`.
 */
import { useGym } from "@/context/GymContext";
import { CrowdInfo, getCrowdInfo } from "@/utils/gymHelpers";

export function useGymCrowd(): { count: number; info: CrowdInfo } {
  const { activeVisits } = useGym();

  const count = activeVisits.length;
  return { count, info: getCrowdInfo(count) };
}
