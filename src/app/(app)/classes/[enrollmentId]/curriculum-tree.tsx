import Link from "next/link";

import type { ContentKind, CurriculumModule, LockStatus } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

/**
 * Server Component — tidak ada `"use client"`. Pohon kurikulum tidak punya
 * interaksi apa pun, jadi kode komponen ini tidak ikut ke bundel klien.
 * (Runtime dasar Next tetap dikirim di setiap halaman App Router; yang
 * dihindari di sini adalah menambah kode komponen di atasnya.)
 */

const KIND_LABELS: Record<ContentKind, string> = {
  lesson: "Materi",
  quiz: "Kuis",
  assignment: "Tugas",
  live_session: "Sesi langsung",
};

function kindLabel(kind: ContentKind): string {
  // Fallback untuk `kind` yang belum dikenal: tampilkan nilai aslinya alih-alih
  // kosong, supaya jenis baru dari backend langsung terlihat saat integrasi.
  return KIND_LABELS[kind] ?? kind;
}

/**
 * `position` menentukan urutan tampilan. `Array.prototype.sort` bersifat stabil,
 * jadi `position` kembar mempertahankan urutan asli dari backend.
 */
function byPosition<T extends { position: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position);
}

/** `null` berarti pemeriksaan gembok gagal, bukan berarti terbuka. */
export type LockStatusMap = ReadonlyMap<number, LockStatus | null>;

export function CurriculumTree({
  modules,
  lockStatuses,
  enrollmentId,
}: {
  modules: CurriculumModule[];
  lockStatuses: LockStatusMap;
  enrollmentId: number;
}) {
  if (modules.length === 0) {
    return (
      <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
        Kurikulum kelas ini belum berisi modul.
      </p>
    );
  }

  return (
    <ol className="space-y-4">
      {byPosition(modules).map((module) => (
        <li key={module.module_id} className="rounded-md border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-medium">
              <span className="text-slate-400">{module.position}.</span> {module.title}
            </h2>
          </div>

          {module.contents.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500">Modul ini belum berisi konten.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {byPosition(module.contents).map((content) => (
                <ContentRow
                  key={content.content_item_id}
                  content={content}
                  status={lockStatuses.get(content.content_item_id) ?? null}
                  known={lockStatuses.has(content.content_item_id)}
                  enrollmentId={enrollmentId}
                />
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

function ContentRow({
  content,
  status,
  known,
  enrollmentId,
}: {
  content: CurriculumModule["contents"][number];
  status: LockStatus | null;
  known: boolean;
  enrollmentId: number;
}) {
  const unknown = known && status === null;
  // Status tidak diketahui diperlakukan sebagai terkunci. Bila ragu, pilih yang
  // tertutup — menampilkan konten sebagai terbuka padahal belum tentu justru
  // menyesatkan.
  const locked = status?.locked ?? true;
  const prerequisites = status?.missing_prerequisites ?? [];

  // Kuis menuju halaman pengerjaannya (F-03); tiga `kind` lain menuju halaman
  // detail baca-saja (F-10). Keduanya hanya bila konten tidak terkunci.
  //
  // Konten terkunci dirender sebagai teks mati, bukan tautan yang dinonaktifkan
  // lewat CSS — tidak ada `href` yang bisa disalin atau dibuka di tab baru.
  const href = locked
    ? null
    : content.kind === "quiz"
      ? ROUTES.quiz(enrollmentId, content.content_item_id)
      : ROUTES.content(enrollmentId, content.content_item_id);

  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={locked ? "text-slate-500" : "text-slate-900"}>
            <span aria-hidden="true">{locked ? "🔒 " : ""}</span>
            {href ? (
              <Link href={href} className="underline">
                {content.title}
              </Link>
            ) : (
              content.title
            )}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{kindLabel(content.kind)}</span>
            {content.is_graded ? (
              <span className="rounded bg-slate-100 px-1.5 py-0.5">dinilai</span>
            ) : null}
          </p>
        </div>

        <span className="shrink-0 text-xs text-slate-500">
          {unknown ? "status tidak diketahui" : locked ? "terkunci" : "terbuka"}
        </span>
      </div>

      {locked && prerequisites.length > 0 ? (
        <div className="mt-2 rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <p className="font-medium">Prasyarat yang belum terpenuhi:</p>
          <ul className="mt-1 list-inside list-disc">
            {prerequisites.map((prerequisite) => (
              <li key={prerequisite}>{prerequisite}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {unknown ? (
        <p className="mt-2 rounded bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Status gembok gagal diambil dari backend. Konten diperlakukan sebagai terkunci.
        </p>
      ) : null}
    </li>
  );
}
