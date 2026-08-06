import type { Metadata } from "next";

// `apiRequest` yang murni, bukan `callApi`.
//
// `callApi` mengambil token dari sesi; endpoint ini tidak berautentikasi, jadi
// token tidak diperlukan. Memakai versi murni berarti halaman ini tidak pernah
// mengimpor kode yang dapat membaca cookie sesi sama sekali — sifat yang dapat
// diperiksa dari daftar impor, bukan sekadar dijanjikan.
import { apiRequest } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi } from "@/lib/api/result";
import type { CertificateVerification } from "@/lib/api/types";
import { formatServerDateTime } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "Verifikasi sertifikat",
  description: "Periksa keabsahan sertifikat menggunakan nomor serialnya.",
  // Halaman hasil memuat nama orang. Tanpa ini, tautan yang tersebar bisa
  // membuat nama learner beserta programnya ditemukan lewat mesin pencari —
  // kelas paparan yang sama dengan yang dikurangi M11 di sisi backend.
  robots: { index: false, follow: false },
};

/** Batas panjang masukan yang dipantulkan kembali ke layar. */
const MAX_ECHO = 120;

function truncate(value: string): string {
  return value.length > MAX_ECHO ? `${value.slice(0, MAX_ECHO)}…` : value;
}

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ serial?: string }>;
}) {
  const { serial: rawSerial } = await searchParams;
  const serial = (rawSerial ?? "").trim();

  // Format serial tidak disebutkan kontrak, jadi tidak divalidasi di sini.
  // Regex tebakan berisiko menolak serial yang sebenarnya sah — kegagalan yang
  // membingungkan justru pada halaman yang tugasnya meyakinkan.
  const result = serial
    ? await loadApi(() =>
        apiRequest<CertificateVerification>(endpoints.certificateVerify(), {
          searchParams: { serial },
        }),
      )
    : null;

  return (
    <main className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-xl font-semibold">Verifikasi sertifikat</h1>
      <p className="mt-1 text-sm text-slate-600">
        Masukkan nomor serial sertifikat. Halaman ini tidak memerlukan login.
      </p>

      {/*
        Form GET biasa, bukan komponen klien.

        Pencarian tidak punya efek samping, sehingga GET adalah metode yang
        tepat. Hasilnya: hasil verifikasi punya URL sendiri yang dapat
        dibagikan, dan seluruh halaman tetap berfungsi walau JavaScript
        dimatikan — perilaku yang dapat diperiksa dengan `curl`.

        Catatan: Next tetap mengirim runtime dasarnya di setiap halaman App
        Router. Yang tidak ada di sini adalah kode komponen milik halaman ini
        sendiri; fungsinya tidak bergantung pada JavaScript sama sekali.
      */}
      <form method="get" action="/verify" className="mt-6 flex flex-wrap gap-2">
        <input
          type="text"
          name="serial"
          defaultValue={serial}
          placeholder="Nomor serial"
          required
          autoComplete="off"
          className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          Periksa
        </button>
      </form>

      {result === null ? null : result.ok ? (
        <VerificationCard certificate={result.value} />
      ) : (
        <div
          role="alert"
          className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {/* Pesan backend apa adanya. */}
          <p>{result.message}</p>
          <p className="mt-2 text-xs text-red-600">
            Serial yang diperiksa: <code className="break-all">{truncate(serial)}</code>
          </p>
        </div>
      )}

      <p className="mt-8 text-xs text-slate-500">
        Respons verifikasi sengaja diminimalkan: ia tidak memuat nilai akhir, id enrollment,
        berkas sertifikat, maupun alasan pencabutan. Halaman ini menampilkan tepat apa yang
        dikembalikan backend, tidak lebih.
      </p>
    </main>
  );
}

/**
 * Merender tepat enam medan yang dikembalikan backend.
 *
 * Ketika `valid` bernilai false, alasannya tidak ditampilkan — `revoke_reason`
 * memang tidak dikirim (M11), dan menuliskan dugaan akan tampak seperti fakta.
 */
function VerificationCard({ certificate }: { certificate: CertificateVerification }) {
  const issuedAt = formatServerDateTime(certificate.issued_at);

  return (
    <section className="mt-6 rounded-md border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium">Hasil verifikasi</h2>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${
            certificate.valid ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
          }`}
        >
          {certificate.valid ? "berlaku" : "tidak berlaku"}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
        <dt className="text-slate-500">Nama</dt>
        <dd>{certificate.learner_name}</dd>

        <dt className="text-slate-500">Program</dt>
        <dd>{certificate.program_title}</dd>

        <dt className="text-slate-500">Jenis</dt>
        <dd>{certificate.cert_type}</dd>

        <dt className="text-slate-500">Diterbitkan</dt>
        <dd>{issuedAt ?? <code>{certificate.issued_at}</code>}</dd>

        <dt className="text-slate-500">Serial</dt>
        <dd>
          <code className="break-all">{certificate.serial}</code>
        </dd>
      </dl>

      {!certificate.valid ? (
        <p className="mt-4 rounded bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Backend menandai sertifikat ini tidak berlaku. Alasannya tidak disertakan dalam
          respons publik.
        </p>
      ) : null}
    </section>
  );
}
