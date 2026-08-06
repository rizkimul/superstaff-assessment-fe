"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import type { CertificateClaimResult } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

import { claimCertificate } from "./actions";

export function ClaimPanel({
  enrollmentId,
  passed,
}: {
  enrollmentId: number;
  passed: boolean;
}) {
  const [certificate, setCertificate] = useState<CertificateClaimResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleClaim() {
    setError(null);

    startTransition(async () => {
      const response = await claimCertificate(enrollmentId);

      if (!response.ok) {
        setError(response.message);
        return;
      }

      setCertificate(response.certificate);
      setCopied(false);
    });
  }

  async function handleCopy(serial: string) {
    try {
      await navigator.clipboard.writeText(serial);
      setCopied(true);
    } catch {
      // Konteks tidak aman atau izin ditolak. Serialnya tetap tampil sebagai
      // teks yang bisa diblok manual, jadi tidak ada jalan yang tertutup.
      setCopied(false);
    }
  }

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4">
      <h2 className="font-medium">Sertifikat</h2>

      {certificate ? (
        <div className="mt-3 space-y-3">
          <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
            <dt className="text-slate-500">Jenis</dt>
            <dd>{certificate.cert_type}</dd>
            <dt className="text-slate-500">Nilai</dt>
            <dd>{certificate.final_score}</dd>
            <dt className="text-slate-500">Certificate id</dt>
            <dd>{certificate.certificate_id}</dd>
          </dl>

          <div>
            <p className="text-sm text-slate-500">Serial</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <code className="select-all rounded bg-slate-100 px-2 py-1 text-sm break-all">
                {certificate.serial}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(certificate.serial)}
                className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:border-slate-500"
              >
                {copied ? "Tersalin" : "Salin"}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              <Link
                href={ROUTES.verifyWithSerial(certificate.serial)}
                className="underline"
              >
                Buka halaman verifikasi publik
              </Link>{" "}
              — halaman itu dapat dibuka tanpa login, termasuk di jendela penyamaran.
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-600">
          {passed
            ? "Nilai Anda lulus menurut backend. Klaim sertifikat untuk memperoleh serial."
            : "Nilai belum lulus menurut backend, sehingga klaim kemungkinan besar ditolak."}
        </p>
      )}

      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        onClick={handleClaim}
        // Tombol ini sengaja tetap dapat ditekan dalam keadaan apa pun —
        // termasuk saat `passed: false` dan setelah klaim berhasil.
        //
        // Kelayakan klaim juga bergantung pada izin CERTIFICATE_SELF_SERVICE,
        // yang tidak muncul di respons mana pun yang dikonsumsi frontend. Jadi
        // klien memang tidak punya dasar untuk menghakimi, dan menonaktifkan
        // tombol hanya akan menyembunyikan penolakan backend — padahal penolakan
        // itulah buktinya aturan ditegakkan server.
        disabled={pending}
        className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Mengklaim…" : certificate ? "Klaim lagi" : "Klaim sertifikat"}
      </button>

      {certificate ? (
        <p className="mt-2 text-xs text-slate-500">
          Menekan &ldquo;Klaim lagi&rdquo; akan ditolak backend — klaim ganda tidak diizinkan.
          Tombolnya dibiarkan aktif justru supaya penolakan itu dapat diperlihatkan.
        </p>
      ) : null}
    </section>
  );
}
