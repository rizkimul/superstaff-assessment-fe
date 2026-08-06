import Link from "next/link";
import { notFound } from "next/navigation";

import { ROUTES } from "@/lib/routes";

import { QuizRunner } from "./quiz-runner";

/** Kedua id berasal dari URL; hanya bilangan bulat positif diterima. */
function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/**
 * Halaman ini sengaja tidak memanggil backend saat dirender.
 *
 * `POST /quiz_attempt/start` punya efek samping — ia menaikkan `attempt_no`,
 * dan jumlah percobaan dibatasi backend (H11). Bila dipanggil saat render,
 * satu jatah percobaan terbakar setiap kali halaman dimuat ulang, dan bahkan
 * prefetch tautan oleh Next bisa membakarnya tanpa disadari pengguna.
 *
 * Karena itu attempt baru dibuat oleh Server Action setelah tombol ditekan.
 */
export default async function QuizPage({
  params,
}: {
  params: Promise<{ enrollmentId: string; contentItemId: string }>;
}) {
  const { enrollmentId: rawEnrollmentId, contentItemId: rawContentItemId } = await params;

  const enrollmentId = parseId(rawEnrollmentId);
  const contentItemId = parseId(rawContentItemId);
  if (enrollmentId === null || contentItemId === null) notFound();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href={ROUTES.classDetail(enrollmentId)} className="text-sm text-slate-600 underline">
          ← Kembali ke kurikulum
        </Link>
        <h1 className="text-xl font-semibold">Kuis</h1>
        <p className="text-sm text-slate-600">
          enrollment #{enrollmentId} · konten #{contentItemId}
        </p>
      </div>

      {/* Status gembok tidak diperiksa ulang di sini. Bila konten ini terkunci
          atau bukan milik pemanggil, `start` akan ditolak backend dan pesannya
          ditampilkan apa adanya — itu penegakan yang sesungguhnya. */}
      <QuizRunner enrollmentId={enrollmentId} contentItemId={contentItemId} />
    </div>
  );
}
