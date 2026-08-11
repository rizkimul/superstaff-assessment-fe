import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import type { AuthorCurriculumModule, QuizAttachment, QuizSummary } from "@/lib/api/author";
import { readQuizAttachment } from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApi, callApiPaginated } from "@/lib/api/server";
import type { ContentKind, ContentSidecar } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

import { AttachQuiz } from "./attach-quiz";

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

/** `position` menentukan urutan; `sort` stabil, jadi nilai kembar tidak diacak. */
function byPosition<T extends { position: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position);
}

/**
 * Kurikulum sisi penyusun.
 *
 * Dari sinilah `content_item_id` dipilih untuk dipasangi kuis (tahap D) dan
 * untuk komponen skema penilaian (F-14) — bukan diketik. Bentuk responsnya
 * sama dengan kurikulum learner, ditambah `configured` per konten.
 */
export default async function AuthorCurriculumPage({
  params,
  searchParams,
}: {
  params: Promise<{ programVersionId: string }>;
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { programVersionId: rawId } = await params;
  const { reauth } = await searchParams;

  const programVersionId = parseId(rawId);
  if (programVersionId === null) notFound();

  const result = await loadApi(() =>
    callApi<AuthorCurriculumModule[]>(endpoints.programVersionCurriculum(programVersionId)),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.manageProgramDetail(programVersionId)}?reauth=1`));
  }

  const backLink = (
    <Link href={ROUTES.managePrograms} className="text-sm text-slate-600 underline">
      ← Kembali ke daftar program version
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
      </div>
    );
  }

  const modules = result.value;
  const contentCount = modules.reduce((total, module) => total + module.contents.length, 0);

  // Daftar kuis untuk pemasangan. Kegagalannya tidak menggagalkan halaman —
  // kurikulumnya tetap terbaca, hanya pemasangan yang tidak tersedia.
  const quizzesResult = await loadApi(() =>
    callApiPaginated<QuizSummary[]>(endpoints.quizList(), {
      searchParams: { page: 1, pageSize: 100 },
    }),
  );
  const quizzes = quizzesResult.ok ? quizzesResult.value.items : [];

  // Kurikulum penyusun (T-64) hanya mengirim `configured`, tidak versi kuis yang
  // terpasang; sidecar-lah yang memuatnya. Satu panggilan per konten kuis —
  // jumlahnya kecil, dan tanpa ini "Tukar versi" ditekan tanpa tahu versi
  // sekarang, yaitu id buta yang F-13 justru ada untuk menghapus.
  //
  // Kunci yang absen di `Map` berarti sidecar-nya gagal dibaca; nilai `null`
  // berarti terbaca dan memang belum ada kuis terpasang. Dua keadaan berbeda,
  // dan layar membedakannya.
  const attachments = new Map<number, QuizAttachment | null>();
  await Promise.all(
    modules
      .flatMap((module) => module.contents)
      .filter((content) => content.kind === "quiz")
      .map(async ({ content_item_id: contentItemId }) => {
        const sidecar = await loadApi(() =>
          callApi<ContentSidecar>(endpoints.contentSidecar(), {
            searchParams: { content_item_id: contentItemId },
          }),
        );
        if (!sidecar.ok) return;
        attachments.set(
          contentItemId,
          readQuizAttachment(sidecar.value.configured, sidecar.value.sidecar),
        );
      }),
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <h1 className="text-xl font-semibold">Kurikulum</h1>
        <p className="text-sm text-slate-600">
          program_version #{programVersionId} · {modules.length} modul · {contentCount} konten
        </p>
      </div>

      {modules.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          Program version ini belum berisi modul.
        </p>
      ) : (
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
                    <li key={content.content_item_id} className="px-4 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p>{content.title}</p>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span>{KIND_LABELS[content.kind] ?? content.kind}</span>
                            <span>·</span>
                            <span>content_item #{content.content_item_id}</span>
                            {content.is_graded ? (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5">dinilai</span>
                            ) : null}
                          </p>
                        </div>

                        {/* `configured` dibedakan tiga keadaan, seperti di F-10:
                            sidecar terisi, belum diisi, dan medannya tidak
                            dikirim sama sekali. */}
                        {content.configured === undefined ? (
                          <span className="text-xs text-slate-400" title="Tidak disebutkan backend">
                            —
                          </span>
                        ) : content.configured ? (
                          <span className="text-xs text-slate-500">terkonfigurasi</span>
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                            belum dikonfigurasi
                          </span>
                        )}
                      </div>

                      {/* Hanya konten bertipe kuis yang dapat dipasangi kuis —
                          backend membalas `404 Quiz content item not found.`
                          untuk yang lain, jadi menampilkannya di sini hanya
                          akan mengundang penolakan yang bisa dihindari. */}
                      {content.kind === "quiz" ? (
                        <div className="mt-2">
                          <AttachQuiz
                            programVersionId={programVersionId}
                            contentItemId={content.content_item_id}
                            quizzes={quizzes}
                            current={attachments.get(content.content_item_id) ?? null}
                            currentKnown={attachments.has(content.content_item_id)}
                          />
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}

      <p className="text-sm">
        <Link href={ROUTES.manageGradingScheme(programVersionId)} className="underline">
          Skema penilaian program version ini →
        </Link>
      </p>
    </div>
  );
}
