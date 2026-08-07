import Link from "next/link";
import { redirect } from "next/navigation";

import type { ProgramVersionSummary } from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApiPaginated } from "@/lib/api/server";
import { ROUTES } from "@/lib/routes";

const PAGE_SIZE = 20;

function parsePage(raw: string | undefined): number {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 ? value : 1;
}

/**
 * Titik masuk rantai penyusunan.
 *
 * Sebelum T-63, `program_version_id` tidak pernah dikembalikan endpoint mana
 * pun — ia hanya pernah menjadi masukan. Halaman ini yang memutus lingkaran
 * itu, sehingga seluruh alur penyusun dapat ditelusuri tanpa satu pun id
 * diketik manual, sama seperti yang T-61/T-62 lakukan untuk learner.
 */
export default async function ProgramVersionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; reauth?: string }>;
}) {
  const { page: rawPage, reauth } = await searchParams;
  const page = parsePage(rawPage);

  const result = await loadApi(() =>
    callApiPaginated<ProgramVersionSummary[]>(endpoints.programVersions(), {
      searchParams: { page, pageSize: PAGE_SIZE },
    }),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.managePrograms}?page=${page}&reauth=1`));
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
        <h1 className="text-xl font-semibold">Program version</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const { items: versions, pagination } = result.value;
  const totalPage = pagination?.totalPage ?? 1;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <h1 className="text-xl font-semibold">Program version</h1>
        <p className="text-sm text-slate-600">
          {pagination ? `${pagination.totalRow} versi terdaftar.` : "Daftar versi program."}
        </p>
      </div>

      {versions.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          Belum ada program version.
        </p>
      ) : (
        <ul className="space-y-3">
          {versions.map((version) => (
            <li key={version.program_version_id}>
              <Link
                href={ROUTES.manageProgramDetail(version.program_version_id)}
                className="block rounded-md border border-slate-200 bg-white p-4 hover:border-slate-400"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-medium">{version.program_title}</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      versi {version.version_no} · {version.module_count} modul
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    {version.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  program_version #{version.program_version_id}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPage > 1 ? (
        <nav className="flex items-center justify-between text-sm" aria-label="Paginasi">
          {page > 1 ? (
            <Link href={`${ROUTES.managePrograms}?page=${page - 1}`} className="underline">
              ← Sebelumnya
            </Link>
          ) : (
            <span className="text-slate-400">← Sebelumnya</span>
          )}
          <span className="text-slate-600">
            Halaman {page} dari {totalPage}
          </span>
          {page < totalPage ? (
            <Link href={`${ROUTES.managePrograms}?page=${page + 1}`} className="underline">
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
