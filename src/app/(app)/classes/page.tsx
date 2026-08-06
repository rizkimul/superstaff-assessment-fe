import { redirect } from "next/navigation";

import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/errors";
import { callApi } from "@/lib/api/server";
import { ROLE_LEARNER, type AuthUser } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

/**
 * Tujuan pengalihan setelah login. Di F-01 halaman ini baru membuktikan
 * sesinya hidup dengan memanggil `GET /auth/me` dari sisi server. Daftar kelas
 * sesungguhnya (`GET /enrollment/mine`) adalah pekerjaan F-02.
 */
export default async function ClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { reauth } = await searchParams;

  let user: AuthUser | null = null;
  let failure: string | null = null;
  let unauthorized = false;

  try {
    user = await callApi<AuthUser>(endpoints.me());
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      unauthorized = true;
    } else {
      failure = error instanceof Error ? error.message : "Gagal memuat profil.";
    }
  }

  // `redirect()` bekerja dengan melempar, jadi ia harus berada di luar blok
  // try — di dalamnya, ia akan tertangkap `catch` dan pengalihan batal.
  //
  // Penanda `reauth` membuat perbaikan ini hanya dicoba sekali. Tanpa itu,
  // backend yang terus membalas 401 menghasilkan pengalihan bolak-balik tanpa
  // henti antara halaman ini dan route refresh.
  if (unauthorized && reauth !== "1") {
    const back = encodeURIComponent(`${ROUTES.classes}?reauth=1`);
    redirect(`/api/auth/refresh?next=${back}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Kelas saya</h1>
        <p className="mt-1 text-sm text-slate-600">
          Daftar kelas dari <code>GET /enrollment/mine</code> ditambahkan pada F-02.
        </p>
      </div>

      {unauthorized ? (
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          Sesi ditolak backend meski sudah diperbarui. Silakan masuk kembali.
        </p>
      ) : null}

      {failure ? (
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {failure}
        </p>
      ) : null}

      {user ? (
        <section className="rounded-md border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-medium text-slate-700">Sesi aktif</h2>
          <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
            <dt className="text-slate-500">Nama</dt>
            <dd>{user.person}</dd>
            <dt className="text-slate-500">Email</dt>
            <dd>{user.email}</dd>
            <dt className="text-slate-500">Peran</dt>
            <dd>
              {user.uslo === ROLE_LEARNER ? "Learner" : `uslo ${user.uslo}`}
            </dd>
          </dl>
          <p className="mt-3 text-xs text-slate-500">
            Data ini diambil server dari <code>GET /auth/me</code>. Token yang dipakai ada di
            cookie <code>httpOnly</code> dan tidak pernah dikirim ke browser.
          </p>
        </section>
      ) : null}
    </div>
  );
}
