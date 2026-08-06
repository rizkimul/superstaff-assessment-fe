"use server";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import type { CertificateClaimResult } from "@/lib/api/types";

/**
 * Server Action — endpoint POST yang terbuka ke jaringan, sama seperti pada
 * F-03. Argumennya datang dari browser dan divalidasi di sini; token tidak
 * pernah menjadi argumen, selalu diambil ulang dari cookie oleh `callApi`.
 */

function positiveInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

export type ClaimCertificateResult =
  | { ok: true; certificate: CertificateClaimResult }
  | { ok: false; message: string };

export async function claimCertificate(rawEnrollmentId: unknown): Promise<ClaimCertificateResult> {
  const enrollmentId = positiveInteger(rawEnrollmentId);

  if (enrollmentId === null) {
    return { ok: false, message: "Permintaan tidak sah." };
  }

  const result = await loadApi(() =>
    callApi<CertificateClaimResult>(endpoints.certificateClaim(), {
      method: "POST",
      // `file_key` dikirim `null` sesuai kontrak. Kegunaannya tidak dijelaskan
      // di sana, jadi tidak diisi dengan tebakan apa pun.
      body: { enrollment_id: enrollmentId, file_key: null },
    }),
  );

  // Mencakup penolakan klaim ganda, nilai belum memenuhi syarat, dan izin
  // `CERTIFICATE_SELF_SERVICE` yang tidak dimiliki. Ketiganya keputusan
  // backend, dan pesannya diteruskan apa adanya.
  if (!result.ok) return { ok: false, message: result.message };

  return { ok: true, certificate: result.value };
}
