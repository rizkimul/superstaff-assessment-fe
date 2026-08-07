import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import type { AuthorQuestionDetail, AuthorQuestionVersion } from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import type { QuestionKind } from "@/lib/api/types";
import { formatServerDateTime } from "@/lib/datetime";
import { ROUTES } from "@/lib/routes";

import { QuestionForm } from "../question-form";
import { PublishButton } from "./publish-button";

const KIND_LABELS: Record<QuestionKind, string> = {
  single_choice: "Pilihan tunggal",
  multi_choice: "Pilihan ganda",
  essay: "Uraian",
};

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/** Versi terbaru di atas — yang paling sering dilihat penyusun. */
function byVersionDesc(versions: readonly AuthorQuestionVersion[]): AuthorQuestionVersion[] {
  return [...versions].sort((a, b) => b.version_no - a.version_no);
}

/**
 * Detail soal beserta seluruh versinya.
 *
 * ⚠️ Halaman ini **menampilkan kunci jawaban**. Itu memang tugas antarmuka
 * penyusun. Yang menjamin ia tidak menyeberang ke learner adalah dua hal:
 * halaman learner memakai `quiz_attempt/start`, yang backend-nya memang tidak
 * pernah mengirim `is_correct` (C3, diverifikasi sejak F-07); dan tipe-tipe di
 * sini tinggal di `lib/api/author.ts` yang hanya diimpor dari `manage/**`.
 */
export default async function QuestionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ questionId: string }>;
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { questionId: rawId } = await params;
  const { reauth } = await searchParams;

  const questionId = parseId(rawId);
  if (questionId === null) notFound();

  const result = await loadApi(() =>
    callApi<AuthorQuestionDetail>(endpoints.questionDetail(), {
      searchParams: { question_id: questionId },
    }),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.manageQuestionDetail(questionId)}?reauth=1`));
  }

  const backLink = (
    <Link href={ROUTES.manageQuestions} className="text-sm text-slate-600 underline">
      ← Kembali ke bank soal
    </Link>
  );

  if (!result.ok) {
    return (
      <div className="space-y-4">
        {backLink}
        <h1 className="text-xl font-semibold">Soal</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const question = result.value;
  const versions = byVersionDesc(question.versions);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <h1 className="text-xl font-semibold">Soal #{question.question_id}</h1>
        <p className="text-sm text-slate-600">
          status <code>{question.status}</code> · {versions.length} versi
        </p>
      </div>

      <ol className="space-y-4">
        {versions.map((version) => {
          const publishedAt = formatServerDateTime(version.published_at);

          return (
            <li
              key={version.question_version_id}
              className="rounded-md border border-slate-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-medium">Versi {version.version_no}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {KIND_LABELS[version.kind] ?? version.kind} · question_version #
                    {version.question_version_id}
                    {version.word_limit !== null ? ` · batas ${version.word_limit} kata` : ""}
                  </p>
                </div>

                {/* `published_at` null = draft. Bukan galat, dan bukan sama
                    dengan "tidak diketahui" — ini keadaan yang bermakna. */}
                {version.published_at === null ? (
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                    draft
                  </span>
                ) : (
                  <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-800">
                    terbit {publishedAt ?? version.published_at}
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm">{version.stem}</p>

              {version.options.length > 0 ? (
                <ul className="mt-3 space-y-1 text-sm">
                  {[...version.options]
                    .sort((a, b) => a.position - b.position)
                    .map((option) => (
                      <li key={option.option_id} className="flex items-start gap-2">
                        <span
                          className={
                            option.is_correct ? "text-green-700" : "text-slate-300"
                          }
                          aria-label={option.is_correct ? "kunci jawaban" : "bukan kunci"}
                        >
                          {option.is_correct ? "✓" : "·"}
                        </span>
                        <span className={option.is_correct ? "font-medium" : ""}>
                          {option.body}
                        </span>
                      </li>
                    ))}
                </ul>
              ) : null}

              <div className="mt-4">
                <PublishButton
                  questionId={question.question_id}
                  versionId={version.question_version_id}
                  alreadyPublished={version.published_at !== null}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <section className="space-y-3">
        <h2 className="font-medium">Tambah versi baru</h2>
        <p className="text-sm text-slate-600">
          Versi yang sudah terbit tidak dapat disunting — membuat versi baru adalah jalur yang
          disediakan ADR-003.
        </p>
        <QuestionForm questionId={question.question_id} />
      </section>
    </div>
  );
}
