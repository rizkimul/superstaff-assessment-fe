import Link from "next/link";
import { redirect } from "next/navigation";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApiPaginated } from "@/lib/api/server";
import type { EnrollmentSummary } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

const PAGE_SIZE = 20;

function parsePage(raw: string | undefined): number {
  const value = Number(raw);
  return Number.isInteger(value) && value >= 1 ? value : 1;
}

export default async function ClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; reauth?: string }>;
}) {
  const { page: rawPage, reauth } = await searchParams;
  const page = parsePage(rawPage);

  // Daftar ini sudah tersaring backend: `/enrollment/mine` hanya mengembalikan
  // enrollment milik pemegang token. Tidak ada penyaringan tambahan di sini —
  // menduplikasi aturan kepemilikan di klien hanya menyamarkan siapa yang
  // sebenarnya menegakkannya.
  const result = await loadApi(() =>
    callApiPaginated<EnrollmentSummary[]>(endpoints.enrollmentMine(), {
      searchParams: { page, pageSize: PAGE_SIZE },
    }),
  );

  // Di luar `try` — lihat catatan pada `loadApi`.
  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.classes}?page=${page}&reauth=1`));
  }

  if (!result.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Kelas saya</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const { items: enrollments, pagination } = result.value;
  const totalPage = pagination?.totalPage ?? 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Kelas saya</h1>
        <p className="mt-1 text-sm text-slate-600">
          {pagination
            ? `${pagination.totalRow} kelas terdaftar.`
            : "Kelas yang terdaftar atas nama Anda."}
        </p>
      </div>

      {enrollments.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          Belum ada kelas terdaftar untuk akun ini.
        </p>
      ) : (
        <ul className="space-y-3">
          {enrollments.map((enrollment) => (
            <li key={enrollment.enrollment_id}>
              <Link
                href={ROUTES.classDetail(enrollment.enrollment_id)}
                className="block rounded-md border border-slate-200 bg-white p-4 hover:border-slate-400"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-medium">{enrollment.program_title}</h2>
                    <p className="mt-1 text-sm text-slate-600">{enrollment.cohort_name}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700">
                    {enrollment.status}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  enrollment #{enrollment.enrollment_id}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* Tanpa navigasi ini, learner dengan kelas lebih dari satu halaman akan
          melihat sebagian dan mengira itu seluruhnya. */}
      {totalPage > 1 ? (
        <nav className="flex items-center justify-between text-sm" aria-label="Paginasi">
          {page > 1 ? (
            <Link href={`${ROUTES.classes}?page=${page - 1}`} className="underline">
              ← Sebelumnya
            </Link>
          ) : (
            <span className="text-slate-400">← Sebelumnya</span>
          )}

          <span className="text-slate-600">
            Halaman {page} dari {totalPage}
          </span>

          {page < totalPage ? (
            <Link href={`${ROUTES.classes}?page=${page + 1}`} className="underline">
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
