import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import type { FinalGrade } from "@/lib/api/types";
import { formatServerDateTime } from "@/lib/datetime";
import { ROUTES } from "@/lib/routes";

import { BreakdownView } from "./breakdown-view";
import { ClaimPanel } from "./claim-panel";

function parseEnrollmentId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

export default async function GradePage({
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

  const result = await loadApi(() =>
    callApi<FinalGrade>(endpoints.finalGrade(), {
      searchParams: { enrollment_id: enrollmentId },
    }),
  );

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.grade(enrollmentId)}?reauth=1`));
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
        <h1 className="text-xl font-semibold">Nilai akhir</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const grade = result.value;
  const computedAt = formatServerDateTime(grade.computed_at);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {backLink}
        <h1 className="text-xl font-semibold">Nilai akhir</h1>
        <p className="text-sm text-slate-600">enrollment #{grade.enrollment_id}</p>
      </div>

      {/* `stale: true` berarti sumber nilai berubah dan perhitungan ulang belum
          berjalan. Itu menentukan apakah angka di bawah layak dipercaya, jadi
          ia muncul di atas nilainya — bukan sebagai catatan kaki. */}
      {grade.stale ? (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Backend menandai nilai ini <code>stale</code>: sumbernya berubah dan perhitungan ulang
          belum berjalan. Angka di bawah mungkin belum yang terbaru.
        </p>
      ) : null}

      <section className="rounded-md border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">Skor</p>
            <p className="text-3xl font-semibold tabular-nums">{grade.score}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-sm ${
              grade.passed ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-700"
            }`}
          >
            {grade.passed ? "lulus" : "belum lulus"}
          </span>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Dihitung backend pada {computedAt ?? <code>{grade.computed_at}</code>}. Angka ini
          ditampilkan apa adanya — tidak dihitung ulang maupun dicocokkan dengan rincian di
          sisi klien.
        </p>
      </section>

      <BreakdownView breakdown={grade.breakdown} />

      <ClaimPanel enrollmentId={enrollmentId} passed={grade.passed} />
    </div>
  );
}
