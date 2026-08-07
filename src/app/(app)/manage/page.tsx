import { redirect } from "next/navigation";

import { loadApi, reauthPath } from "@/lib/api/result";
import { currentUser } from "@/lib/api/server";
import { canAuthor, canManageGradingScheme, roleHome, roleLabel } from "@/lib/auth/roles";
import { ROUTES } from "@/lib/routes";

/**
 * Kerangka penyusun.
 *
 * Belum ada alur yang dapat diklik di sini, dan itu bukan kelalaian: F-13
 * (penyusunan kuis) dan F-14 (skema penilaian) terblokir T-63, T-64, dan T-65 —
 * backend belum punya satu pun endpoint daftar di skema baru, sehingga setiap
 * alur penyusun akan menuntut id diketik manual. Itu persis yang T-61 dan T-62
 * hapus untuk learner.
 *
 * Halaman ini menyatakan keadaan itu alih-alih menyembunyikannya. Halaman
 * kosong tanpa sebab akan terbaca sebagai rusak.
 */

type AuthoringFlow = {
  title: string;
  detail: string;
  blockedBy: string;
  adminOnly: boolean;
};

const FLOWS: AuthoringFlow[] = [
  {
    title: "Bank soal & penyusunan kuis",
    detail:
      "Telusuri bank soal, buat soal dan versinya, terbitkan, susun kuis, lalu pasang ke content item.",
    blockedBy: "T-63, T-64, T-65 — tidak ada endpoint daftar untuk soal maupun kuis",
    adminOnly: false,
  },
  {
    title: "Skema penilaian & komponennya",
    detail:
      "Atur skema penilaian sebuah program version beserta bobot tiap komponennya.",
    blockedBy: "T-63, T-64 — `program_version_id` tidak pernah dikembalikan endpoint mana pun",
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
  if (!canAuthor(user.uslo)) redirect(roleHome(user.uslo));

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
            <p className="mt-2 text-xs text-slate-500">Menunggu backend: {flow.blockedBy}</p>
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
        Alur penyusun menuntut penelusuran dari daftar, bukan id yang diketik. Selama endpoint
        daftarnya belum ada, membangunnya berarti meminta penyusun mengetik id manual — hal yang
        justru dihapus untuk learner lewat T-61 dan T-62.
      </p>
    </div>
  );
}
