import Link from "next/link";
import { redirect } from "next/navigation";

import type { QuizSummary } from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApiPaginated } from "@/lib/api/server";
import { ROUTES } from "@/lib/routes";

const PAGE_SIZE = 20;

function parsePage(raw: string | undefined): number {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 ? value : 1;
}

export default async function QuizListPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; reauth?: string }>;
}) {
  const { page: rawPage, reauth } = await searchParams;
  const page = parsePage(rawPage);

  const result = await loadApi(() =>
    callApiPaginated<QuizSummary[]>(endpoints.quizList(), {
      searchParams: { page, pageSize: PAGE_SIZE },
    }),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.manageQuizzes}?page=${page}&reauth=1`));
  }

  const backLink = (
    <Link href={ROUTES.manage} className="text-sm text-slate-600 underline">
      ← Kembali ke Kelola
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

  const { items: quizzes, pagination } = result.value;
  const totalPage = pagination?.totalPage ?? 1;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">Kuis</h1>
          <Link
            href={ROUTES.manageQuizNew}
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white"
          >
            Kuis baru
          </Link>
        </div>
        <p className="text-sm text-slate-600">
          {pagination ? `${pagination.totalRow} kuis terdaftar.` : "Daftar kuis."}
        </p>
      </div>

      {quizzes.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          Belum ada kuis.
        </p>
      ) : (
        <ul className="space-y-3">
          {quizzes.map((quiz) => (
            <li key={quiz.quiz_id} className="rounded-md border border-slate-200 bg-white p-4">
              <p>
                <Link href={ROUTES.manageQuizDetail(quiz.quiz_id)} className="underline">
                  {quiz.title}
                </Link>
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>quiz #{quiz.quiz_id}</span>
                <span>·</span>
                <span>{quiz.version_count} versi</span>
                <span>·</span>
                {/* Hanya versi terbit yang dapat dipasang ke content item. */}
                {quiz.latest_published_version_id === null ? (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-900">
                    belum ada versi terbit
                  </span>
                ) : (
                  <span>terbit v{quiz.latest_published_version_no}</span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}

      {totalPage > 1 ? (
        <nav className="flex items-center justify-between text-sm" aria-label="Paginasi">
          {page > 1 ? (
            <Link href={`${ROUTES.manageQuizzes}?page=${page - 1}`} className="underline">
              ← Sebelumnya
            </Link>
          ) : (
            <span className="text-slate-400">← Sebelumnya</span>
          )}
          <span className="text-slate-600">
            Halaman {page} dari {totalPage}
          </span>
          {page < totalPage ? (
            <Link href={`${ROUTES.manageQuizzes}?page=${page + 1}`} className="underline">
              Berikutnya →
            </Link>
          ) : (
            <span className="text-slate-400">Berikutnya →</span>
          )}
        </nav>
      ) : null}
    </div>
  );
}
