import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import type { AuthorCurriculumModule, GradingScheme } from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi, reauthPath } from "@/lib/api/result";
import { callApi, currentUser } from "@/lib/api/server";
import { canManageGradingScheme } from "@/lib/auth/roles";
import { ROUTES } from "@/lib/routes";

import { AddComponent, ComponentRow, CreateScheme } from "./scheme-controls";

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function byPosition<T extends { position: number }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.position - b.position);
}

/**
 * Skema penilaian sebuah program version (F-14).
 *
 * Halaman ini menutup rantai yang dimulai F-13: tanpa `grading_components`,
 * mesin skor T-50 tidak menghasilkan apa pun dan `/final_grade` selalu `404` —
 * sehingga halaman nilai F-04 tidak akan pernah punya isi. Sejak migrasi 0015,
 * baris di sinilah yang menentukan sebuah kuis dinilai, bukan prefiks judulnya.
 *
 * Penjagaan `/manage/**` sudah Admin-saja sejak F-16, jadi `canManageGradingScheme`
 * di bawah tampak berlebihan hari ini. Ia tetap ada karena di backend
 * `GRADING_SCHEME_MANAGE` dan `CATALOG_PROGRAM_READ` adalah dua izin berbeda
 * yang kebetulan sama-sama milik Admin; menyandarkan halaman ini pada kebetulan
 * itu akan menyesatkan begitu salah satunya bergeser.
 */
export default async function GradingSchemePage({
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

  const here = ROUTES.manageGradingScheme(programVersionId);

  const userResult = await loadApi(() => currentUser());
  if (!userResult.ok && userResult.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${here}?reauth=1`));
  }
  if (userResult.ok && !canManageGradingScheme(userResult.value.uslo)) {
    redirect(ROUTES.manageProgramDetail(programVersionId));
  }

  const [schemeResult, curriculumResult] = await Promise.all([
    loadApi(() =>
      callApi<GradingScheme>(endpoints.gradingScheme(), {
        searchParams: { program_version_id: programVersionId },
      }),
    ),
    loadApi(() =>
      callApi<AuthorCurriculumModule[]>(endpoints.programVersionCurriculum(programVersionId)),
    ),
  ]);

  if (!schemeResult.ok && schemeResult.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${here}?reauth=1`));
  }

  const backLink = (
    <Link
      href={ROUTES.manageProgramDetail(programVersionId)}
      className="text-sm text-slate-600 underline"
    >
      ← Kembali ke kurikulum
    </Link>
  );

  const header = (
    <div className="space-y-2">
      {backLink}
      <h1 className="text-xl font-semibold">Skema penilaian</h1>
      <p className="text-sm text-slate-600">program_version #{programVersionId}</p>
    </div>
  );

  // `404` di sini berarti program version ini belum punya skema — keadaan sah
  // dan justru titik awal halaman ini, bukan galat. Galat lain tetap ditampilkan
  // apa adanya.
  if (!schemeResult.ok && schemeResult.status === 404) {
    return (
      <div className="space-y-6">
        {header}
        <CreateScheme programVersionId={programVersionId} />
      </div>
    );
  }

  if (!schemeResult.ok) {
    return (
      <div className="space-y-4">
        {header}
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {schemeResult.message}
        </p>
      </div>
    );
  }

  const scheme = schemeResult.value;
  const contents = curriculumResult.ok
    ? byPosition(curriculumResult.value).flatMap((module) => byPosition(module.contents))
    : [];
  const scoredContentItemIds = scheme.components.map((component) => component.content_item_id);

  return (
    <div className="space-y-6">
      {header}

      {/* Ketiga angka ini dihitung backend. Tidak ada penjumlahan di layar —
          aturan yang sama dengan `breakdown` di F-04 dan F-11. */}
      <div className="flex flex-wrap items-center gap-4 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm">
        <span>
          Total bobot <strong>{scheme.total_weight}</strong>
        </span>
        <span className="text-slate-500">sisa {scheme.remaining_weight}</span>
        <span className="text-slate-500">ambang lulus {scheme.pass_threshold}</span>
        <span className="text-slate-500">pembulatan {scheme.rounding}</span>
        {scheme.is_valid ? (
          <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-900">
            sah menurut backend
          </span>
        ) : (
          <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
            belum sah menurut backend
          </span>
        )}
      </div>

      {scheme.components.length === 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          Skema ini belum punya komponen.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Label</th>
                <th className="px-4 py-2 font-medium">Content item</th>
                <th className="px-4 py-2 font-medium">Bobot</th>
                <th className="px-4 py-2 font-medium">Sumber</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scheme.components.map((component) => (
                <tr key={component.component_id}>
                  <td className="px-4 py-3">{component.label}</td>
                  <td className="px-4 py-3 text-slate-600">
                    #{component.content_item_id} {component.content_title}
                  </td>
                  <td className="px-4 py-3">{component.weight}</td>
                  {/* Tiga keadaan, seperti `source_kind` di F-11: absen ≠ `null`
                      ≠ berisi. `null` berarti komponen menunjuk konten yang tidak
                      dapat dinilai — sesuatu yang harus terlihat, bukan sel kosong. */}
                  <td className="px-4 py-3 text-slate-600">
                    {component.source_kind === undefined ? (
                      <span className="text-slate-400" title="Tidak disebutkan backend">
                        —
                      </span>
                    ) : component.source_kind === null ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">
                        tidak dapat dinilai
                      </span>
                    ) : (
                      component.source_kind
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <ComponentRow programVersionId={programVersionId} component={component} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {curriculumResult.ok ? (
        <AddComponent
          programVersionId={programVersionId}
          gradingSchemeId={scheme.grading_scheme_id}
          contents={contents}
          scoredContentItemIds={scoredContentItemIds}
        />
      ) : (
        // Kurikulum yang gagal diambil hanya menghapus pemilihnya, bukan seluruh
        // halaman — pola yang sama dengan pemilih soal di F-13 tahap C.
        <p className="rounded-md border border-slate-200 bg-white px-4 py-4 text-sm text-slate-600">
          Daftar konten tidak dapat dimuat, jadi komponen baru tidak dapat ditambahkan sekarang:{" "}
          {curriculumResult.message}
        </p>
      )}

      <p className="text-xs text-slate-500">
        Total bobot, sisa, dan status kesahihan datang dari backend. Layar ini tidak menjumlahkan
        bobot sendiri — penolakan <code>SUM(weight) &lt;= 100</code> datang saat menyimpan.
      </p>
    </div>
  );
}
