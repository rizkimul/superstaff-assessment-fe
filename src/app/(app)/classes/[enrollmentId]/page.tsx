import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import type { CurriculumModule, LockStatus } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

import { CurriculumTree, type LockStatusMap } from "./curriculum-tree";

/** Id dari URL adalah masukan pengguna; hanya bilangan bulat positif diterima. */
function parseEnrollmentId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/**
 * Status gembok hanya tersedia satu konten per permintaan, sehingga kurikulum
 * berisi N konten berarti N permintaan.
 *
 * Dijalankan paralel karena semuanya saling bebas, dan dengan `allSettled`
 * bukan `all`: satu pemeriksaan yang gagal tidak boleh mengosongkan seluruh
 * halaman. Konten yang gagal diperiksa dipetakan ke `null` dan diperlakukan
 * sebagai terkunci oleh komponen penampilnya.
 */
async function loadLockStatuses(
  enrollmentId: number,
  contentItemIds: readonly number[],
): Promise<LockStatusMap> {
  const settled = await Promise.allSettled(
    contentItemIds.map((contentItemId) =>
      callApi<LockStatus>(endpoints.lockStatus(contentItemId), {
        searchParams: { enrollment_id: enrollmentId },
      }),
    ),
  );

  return new Map(
    contentItemIds.map((contentItemId, index) => {
      const outcome = settled[index];
      return [contentItemId, outcome.status === "fulfilled" ? outcome.value : null];
    }),
  );
}

export default async function CurriculumPage({
  params,
  searchParams,
}: {
  params: Promise<{ enrollmentId: string }>;
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { enrollmentId: rawId } = await params;
  const { reauth } = await searchParams;

  const enrollmentId = parseEnrollmentId(rawId);
  if (enrollmentId === null) notFound();

  // Kepemilikan ditegakkan backend: kurikulum milik orang lain dibalas 403.
  // Tidak ada pemeriksaan pendahuluan di sini — penolakan backend itulah
  // buktinya, dan menampilkannya lebih jujur daripada menyembunyikannya.
  const result = await loadApi(() =>
    callApi<CurriculumModule[]>(endpoints.curriculum(enrollmentId)),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.classDetail(enrollmentId)}?reauth=1`));
  }

  const backLink = (
    <Link href={ROUTES.classes} className="text-sm text-slate-600 underline">
      ← Kembali ke kelas saya
    </Link>
  );

  if (!result.ok) {
    return (
      <div className="space-y-4">
        {backLink}
        <h1 className="text-xl font-semibold">Kurikulum</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
        {result.status === 403 ? (
          <p className="text-xs text-slate-500">
            Penolakan ini datang dari backend, bukan dari halaman ini — kurikulum hanya dapat
            dibaca pemilik enrollment-nya.
          </p>
        ) : null}
      </div>
    );
  }

  const modules = result.value;
  const contentItemIds = modules.flatMap((module) =>
    module.contents.map((content) => content.content_item_id),
  );
  const lockStatuses = await loadLockStatuses(enrollmentId, contentItemIds);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <h1 className="text-xl font-semibold">Kurikulum</h1>
        <p className="text-sm text-slate-600">
          enrollment #{enrollmentId} · {modules.length} modul · {contentItemIds.length} konten
        </p>
        {/* Seluruh alur harus dapat ditelusuri dari daftar kelas tanpa satu pun
            id diketik manual — itu alasan T-61/T-62 dibuat di backend. */}
        <Link href={ROUTES.grade(enrollmentId)} className="inline-block text-sm underline">
          Lihat nilai akhir & sertifikat →
        </Link>
      </div>

      <CurriculumTree
        modules={modules}
        lockStatuses={lockStatuses}
        enrollmentId={enrollmentId}
      />

      <p className="text-xs text-slate-500">
        Gembok di sini mengikuti <code>lock_status</code> dari backend dan bersifat penanda.
        Penolakan sesungguhnya terjadi saat konten dijalankan: memulai kuis yang terkunci
        tetap ditolak backend meski tautannya dibuka langsung.
      </p>
    </div>
  );
}
