import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import type { AuthorQuizDetail, AuthorQuizVersion, QuestionSummary } from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApi, callApiPaginated } from "@/lib/api/server";
import { formatServerDateTime } from "@/lib/datetime";
import { ROUTES } from "@/lib/routes";

import { VersionControls } from "./version-controls";

/** Cukup untuk bank soal demo; paginasi penuh menyusul bila datanya bertambah. */
const QUESTION_PICKER_SIZE = 100;

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function byVersionDesc(versions: readonly AuthorQuizVersion[]): AuthorQuizVersion[] {
  return [...versions].sort((a, b) => b.version_no - a.version_no);
}

export default async function QuizDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ quizId: string }>;
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { quizId: rawId } = await params;
  const { reauth } = await searchParams;

  const quizId = parseId(rawId);
  if (quizId === null) notFound();

  const result = await loadApi(() =>
    callApi<AuthorQuizDetail>(endpoints.quizDetail(), {
      searchParams: { quiz_id: quizId },
    }),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.manageQuizDetail(quizId)}?reauth=1`));
  }

  const backLink = (
    <Link href={ROUTES.manageQuizzes} className="text-sm text-slate-600 underline">
      ← Kembali ke daftar kuis
    </Link>
  );

  if (!result.ok) {
    return (
      <div className="space-y-4">
        {backLink}
        <h1 className="text-xl font-semibold">Kuis</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const quiz = result.value;

  // Daftar soal untuk pemilih. Kegagalannya tidak menggagalkan halaman —
  // versi kuis tetap terbaca, hanya penambahan soal yang tidak tersedia.
  const questionsResult = await loadApi(() =>
    callApiPaginated<QuestionSummary[]>(endpoints.questionList(), {
      searchParams: { page: 1, pageSize: QUESTION_PICKER_SIZE },
    }),
  );
  const questions = questionsResult.ok ? questionsResult.value.items : [];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <h1 className="text-xl font-semibold">{quiz.title}</h1>
        {quiz.description ? (
          <p className="text-sm text-slate-600">{quiz.description}</p>
        ) : null}
        <p className="text-sm text-slate-600">
          quiz #{quiz.quiz_id} · {quiz.versions.length} versi
        </p>
      </div>

      <ol className="space-y-4">
        {byVersionDesc(quiz.versions).map((version) => {
          const publishedAt = formatServerDateTime(version.published_at);
          const isPublished = version.status === "published";
          const items = [...version.items].sort((a, b) => a.position - b.position);

          return (
            <li
              key={version.quiz_version_id}
              className="rounded-md border border-slate-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-medium">Versi {version.version_no}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    quiz_version #{version.quiz_version_id} · {items.length} soal
                  </p>
                </div>
                {isPublished ? (
                  <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-800">
                    terbit {publishedAt ?? version.published_at}
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                    {version.status}
                  </span>
                )}
              </div>

              {items.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Versi ini belum berisi soal.</p>
              ) : (
                <ol className="mt-3 space-y-1 text-sm">
                  {items.map((item) => (
                    <li key={item.quiz_version_item_id} className="flex gap-2">
                      <span className="text-slate-400">{item.position}.</span>
                      <span>
                        {item.stem}
                        <span className="ml-2 text-xs text-slate-400">
                          question_version #{item.question_version_id} · bobot {item.weight}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              <VersionControls
                quizId={quiz.quiz_id}
                quizVersionId={version.quiz_version_id}
                nextPosition={items.length + 1}
                isPublished={isPublished}
                questions={questions}
              />
            </li>
          );
        })}
      </ol>

      <p className="text-xs text-slate-500">
        Detail kuis tidak memuat kunci jawaban — hanya <code>stem</code> dan <code>kind</code>{" "}
        tiap soal. Memasang kuis terbit ke content item ditambahkan pada tahap D.
      </p>
    </div>
  );
}
