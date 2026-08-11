import Link from "next/link";
import { redirect } from "next/navigation";

import { loadApi, reauthPath } from "@/lib/api/result";
import { currentUser } from "@/lib/api/server";
import { canManageGradingScheme, roleLabel } from "@/lib/auth/roles";
import { ROUTES } from "@/lib/routes";

/**
 * Kerangka penyusun.
 *
 * Belum ada alur yang dapat diklik di sini, dan itu bukan kelalaian —
 * antarmukanya (F-13, F-14) memang belum dibangun. Halaman ini menyatakan
 * keadaan itu alih-alih menyembunyikannya; halaman kosong tanpa sebab akan
 * terbaca sebagai rusak.
 *
 * Hanya Admin yang mencapai halaman ini. Instruktur memegang `QUIZ_WRITE` dan
 * `CONTENT_ITEM_WRITE`, tetapi titik masuk rantai penyusunan adalah
 * `GET /program_version` yang digerbangi `CATALOG_PROGRAM_READ` — milik Admin
 * saja. Lihat `canReachAuthoring()`.
 */

type AuthoringFlow = {
  title: string;
  detail: string;
  /** `null` berarti alurnya belum dibangun; isinya menyebut apa yang ditunggu. */
  href: string | null;
  waitingOn?: string;
  adminOnly: boolean;
};

const FLOWS: AuthoringFlow[] = [
  {
    title: "Program version",
    detail:
      "Titik masuk rantai penyusunan. Dari sini kurikulumnya dibuka untuk memilih content item — bukan diketik.",
    href: ROUTES.managePrograms,
    adminOnly: false,
  },
  {
    title: "Bank soal",
    detail: "Telusuri soal, buat versi barunya, dan terbitkan.",
    href: ROUTES.manageQuestions,
    adminOnly: false,
  },
  {
    title: "Kuis",
    detail:
      "Susun kuis dari soal terbit beserta versinya. Pemasangannya ke content item ada di kurikulum program version.",
    href: ROUTES.manageQuizzes,
    adminOnly: false,
  },
  {
    title: "Skema penilaian & komponennya",
    detail:
      "Atur skema penilaian sebuah program version beserta bobot tiap komponennya. Dibuka dari kurikulum program version, karena tiap komponen menunjuk content item di dalamnya.",
    href: ROUTES.managePrograms,
    adminOnly: true,
  },
];

export default async function ManagePage({
  searchParams,
}: {
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { reauth } = await searchParams;

  const result = await loadApi(() => currentUser());

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.manage}?reauth=1`));
  }

  if (!result.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Kelola</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const user = result.value;

  // Penjagaan peran ada di `manage/layout.tsx` supaya seluruh sub-halaman
  // ikut terlindungi tanpa perlu diulang di sini.

  const visibleFlows = FLOWS.filter(
    (flow) => !flow.adminOnly || canManageGradingScheme(user.uslo),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Kelola</h1>
        <p className="mt-1 text-sm text-slate-600">
          Masuk sebagai {roleLabel(user.uslo)}. Daftar di bawah hanya memuat alur yang dapat
          dijangkau peran ini.
        </p>
      </div>

      <ul className="space-y-3">
        {visibleFlows.map((flow) => (
          <li key={flow.title} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="font-medium">
                {flow.href ? (
                  <Link href={flow.href} className="underline">
                    {flow.title}
                  </Link>
                ) : (
                  flow.title
                )}
              </h2>
              {flow.href ? null : (
                <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                  belum tersedia
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-600">{flow.detail}</p>
            {flow.waitingOn ? (
              <p className="mt-2 text-xs text-slate-500">Menunggu: {flow.waitingOn}</p>
            ) : null}
          </li>
        ))}
      </ul>

      {!canManageGradingScheme(user.uslo) ? (
        <p className="text-xs text-slate-500">
          Skema penilaian tidak tercantum karena izin <code>GRADING_SCHEME_MANAGE</code> hanya
          dimiliki Admin.
        </p>
      ) : null}

      <p className="text-xs text-slate-500">
        Endpoint daftarnya (<code>/program_version</code>, <code>/question/list</code>,{" "}
        <code>/quiz/list</code>) sudah tersedia, sehingga alur penyusun nantinya dapat
        ditelusuri tanpa satu pun id diketik manual — aturan yang sama dengan alur learner.
        Yang belum ada adalah antarmukanya.
      </p>
    </div>
  );
}
