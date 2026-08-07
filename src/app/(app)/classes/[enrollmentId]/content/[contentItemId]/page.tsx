import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import type { ContentKind, ContentSidecar } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

import { SidecarView } from "./sidecar-view";

const KIND_LABELS: Record<ContentKind, string> = {
  lesson: "Materi",
  quiz: "Kuis",
  assignment: "Tugas",
  live_session: "Sesi langsung",
};

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/**
 * Halaman detail konten baca-saja untuk `lesson`, `assignment`, dan
 * `live_session`. Kuis punya halamannya sendiri karena ia interaktif.
 *
 * Status gembok **tidak** diperiksa ulang di sini, konsisten dengan F-02 dan
 * F-03: klien tidak menjadi penjaga. Bila backend menolak konten yang terkunci,
 * penolakannya ditampilkan apa adanya; bila tidak menolak, itu temuan yang
 * dicatat di `docs/PROGRESS.md` — bukan sesuatu yang ditambal di klien.
 */
export default async function ContentPage({
  params,
  searchParams,
}: {
  params: Promise<{ enrollmentId: string; contentItemId: string }>;
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { enrollmentId: rawEnrollmentId, contentItemId: rawContentItemId } = await params;
  const { reauth } = await searchParams;

  const enrollmentId = parseId(rawEnrollmentId);
  const contentItemId = parseId(rawContentItemId);
  if (enrollmentId === null || contentItemId === null) notFound();

  const result = await loadApi(() =>
    callApi<ContentSidecar>(endpoints.contentSidecar(), {
      searchParams: { content_item_id: contentItemId },
    }),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.content(enrollmentId, contentItemId)}?reauth=1`));
  }

  const backLink = (
    <Link href={ROUTES.classDetail(enrollmentId)} className="text-sm text-slate-600 underline">
      ← Kembali ke kurikulum
    </Link>
  );

  if (!result.ok) {
    return (
      <div className="space-y-4">
        {backLink}
        <h1 className="text-xl font-semibold">Konten</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const content = result.value;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <h1 className="text-xl font-semibold">{content.title}</h1>
        <p className="text-sm text-slate-600">
          {KIND_LABELS[content.kind] ?? content.kind} · konten #{content.content_item_id}
        </p>
      </div>

      {content.configured ? (
        <section className="rounded-md border border-slate-200 bg-white p-4">
          <SidecarView kind={content.kind} sidecar={content.sidecar} />
        </section>
      ) : (
        /* Tiga keadaan yang harus dapat dibedakan: galat HTTP di atas, "belum
           dikonfigurasi" di sini, dan isi sidecar. Menyamakan yang kedua dengan
           galat akan membuat konten yang sah terlihat rusak. */
        <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          Konten ini belum dikonfigurasi — backend membalas <code>configured: false</code>.
          Bukan galat, dan bukan berarti kontennya tidak ada.
        </p>
      )}

      {content.kind === "quiz" ? (
        <p className="text-sm">
          <Link href={ROUTES.quiz(enrollmentId, content.content_item_id)} className="underline">
            Kerjakan kuis ini →
          </Link>
        </p>
      ) : null}

      <details className="text-xs text-slate-500">
        <summary className="cursor-pointer">Lihat JSON mentah dari backend</summary>
        <pre className="mt-2 overflow-x-auto rounded bg-slate-50 p-3 text-slate-700">
          {JSON.stringify(content, null, 2)}
        </pre>
      </details>
    </div>
  );
}
