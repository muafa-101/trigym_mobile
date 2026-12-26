/**
 * paymentService.ts
 * ------------------------------------------------------------------
 * Pintu masuk SEMUA urusan pembayaran.
 *
 * Alur QRIS Terpusat (Mirip WhatsApp Web):
 *   1. `createPendingPayment()` -> simpan transaksi baru ke tabel `payments`
 *      dengan `status: "pending"` dan buat URL QRIS unik.
 *   2. Halaman QRIS (`perpanjang-qris.tsx`) menampilkan QR & mendengarkan
 *      perubahan baris tersebut via Supabase Realtime + polling.
 *   3. Ketika HP ke-2 memindai QR & klik Bayar (atau tombol simulasi
 *      `confirmPayment()` ditekan), `status` berubah menjadi `"success"`.
 *   4. HP member otomatis mendeteksi `"success"` lalu memperpanjang
 *      masa berlaku membership.
 */
import { QRIS_CONFIRM_BASE_URL } from "@/const/gymConfig";
import { supabase } from "@/services/supabaseClient";
import { MembershipPlan } from "@/types/gym";

export interface PaymentRequest {
  memberId: string;
  plan: MembershipPlan;
}

export interface PaymentResult {
  success: boolean;
  transactionId?: string;
  qrisUrl?: string;
  message?: string;
}

export type PaymentStatus = "pending" | "success" | "failed" | "cancelled";

/** Menyusun URL konfirmasi QRIS untuk disematkan ke QR Code. */
export function buildQrisPaymentUrl(
  transactionId: string,
  plan: MembershipPlan,
): string {
  const params = new URLSearchParams({
    tx: transactionId,
    plan: plan.label,
    amount: String(plan.price),
  });
  return `${QRIS_CONFIRM_BASE_URL}?${params.toString()}`;
}

/** Membuat transaksi QRIS baru dengan status awal `"pending"`. */
export async function createPendingPayment(
  request: PaymentRequest,
): Promise<PaymentResult> {
  const transactionId = `QRIS-${request.memberId}-${Date.now()}`;

  const { error } = await supabase.from("payments").insert({
    member_id: request.memberId,
    plan_id: request.plan.id,
    amount: request.plan.price,
    months: request.plan.months,
    status: "pending",
    transaction_id: transactionId,
    payment_method: "qris",
  });

  if (error) {
    return {
      success: false,
      message: error.message || "Gagal membuat tagihan QRIS.",
    };
  }

  return {
    success: true,
    transactionId,
    qrisUrl: buildQrisPaymentUrl(transactionId, request.plan),
  };
}

/** Membaca status transaksi saat ini dari tabel `payments`. */
export async function getPaymentStatus(
  transactionId: string,
): Promise<PaymentStatus | null> {
  const { data, error } = await supabase
    .from("payments")
    .select("status")
    .eq("transaction_id", transactionId)
    .maybeSingle();

  if (error || !data) return null;
  return data.status as PaymentStatus;
}

/** Mengubah status transaksi menjadi `"success"` (untuk simulasi 1 HP). */
export async function confirmPayment(
  transactionId: string,
): Promise<PaymentResult> {
  const { error } = await supabase
    .from("payments")
    .update({ status: "success" })
    .eq("transaction_id", transactionId);

  if (error) {
    return {
      success: false,
      message: error.message || "Gagal mengonfirmasi pembayaran.",
    };
  }

  return { success: true, transactionId };
}

/** Membatalkan transaksi pending jika user keluar sebelum bayar. */
export async function cancelPendingPayment(
  transactionId: string,
): Promise<void> {
  await supabase
    .from("payments")
    .update({ status: "cancelled" })
    .eq("transaction_id", transactionId)
    .eq("status", "pending");
}

/** Helper lama tetap dipertahankan agar kompatibel jika dipanggil langsung. */
export async function payForMembership(
  request: PaymentRequest,
): Promise<PaymentResult> {
  const transactionId = `DEMO-${request.memberId}-${Date.now()}`;

  const { error } = await supabase.from("payments").insert({
    member_id: request.memberId,
    plan_id: request.plan.id,
    amount: request.plan.price,
    months: request.plan.months,
    status: "success",
    transaction_id: transactionId,
    payment_method: "qris",
  });

  if (error) {
    return {
      success: false,
      message: error.message || "Gagal menyimpan transaksi pembayaran.",
    };
  }

  return {
    success: true,
    transactionId,
  };
}
