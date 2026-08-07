import { redirect } from "next/navigation";

import { loadApi, reauthPath } from "@/lib/api/result";
import { currentUser } from "@/lib/api/server";
import { canReachAuthoring, canManageGradingScheme, roleHome, roleLabel } from "@/lib/auth/roles";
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
  /** Apa yang sebenarnya ditunggu — ditulis sesuai keadaan, bukan asumsi. */
  waitingOn: string;
  adminOnly: boolean;
};

const FLOWS: AuthoringFlow[] = [
  {
    title: "Bank soal & penyusunan kuis",
    detail:
      "Telusuri bank soal, buat soal dan versinya, terbitkan, susun kuis, lalu pasang ke content item.",
    waitingOn: "F-13 di repo ini — endpointnya sudah tersedia sejak 2026-08-07",
    adminOnly: false,
  },
  {
    title: "Skema penilaian & komponennya",
    detail:
      "Atur skema penilaian sebuah program version beserta bobot tiap komponennya.",
    waitingOn: "F-14 di repo ini — endpointnya sudah tersedia sejak 2026-08-07",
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

  // Pengalihan berdasarkan jawaban backend, bukan berdasarkan tebakan klien.
  // Learner yang membuka halaman ini dikembalikan ke daftar kelasnya, bukan
  // dilayani halaman kosong.
  if (!canReachAuthoring(user.uslo)) redirect(roleHome(user.uslo));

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
              <h2 className="font-medium">{flow.title}</h2>
              <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900">
                belum tersedia
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">{flow.detail}</p>
            <p className="mt-2 text-xs text-slate-500">Menunggu: {flow.waitingOn}</p>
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
