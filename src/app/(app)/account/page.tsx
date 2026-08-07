import Link from "next/link";
import { redirect } from "next/navigation";

import { loadApi, reauthPath } from "@/lib/api/result";
import { currentUser } from "@/lib/api/server";
import {
  ROLE_INSTRUCTOR,
  ROLE_LEARNER,
  ROLE_NONE,
  canReachAuthoring,
  roleHome,
  roleLabel,
} from "@/lib/auth/roles";
import { ROUTES } from "@/lib/routes";

/**
 * Halaman untuk peran yang tidak punya halaman awal di prototipe ini.
 *
 * Tiga kelompok berakhir di sini, dan sebabnya berbeda-beda — jadi
 * penjelasannya juga berbeda, bukan satu teks umum:
 *
 * 1. `uslo: 0` — tidak punya baris `user_roles`; setiap endpoint menolak.
 * 2. **Instruktur** — izinnya justru terdokumentasi. Ia memegang `QUIZ_WRITE`
 *    dan `CONTENT_ITEM_WRITE`, tetapi tanpa `CATALOG_PROGRAM_READ` ia tidak
 *    dapat menemukan `program_version_id`, sehingga rantai penyusunan tak
 *    terjangkau olehnya (F-16).
 * 3. Moderator dan Affiliator — izinnya tidak disebut dokumentasi backend,
 *    jadi tidak ditebak.
 *
 * Menyamakan ketiganya membuang informasi yang justru paling berguna bagi yang
 * membacanya — pola yang sama dengan `source_kind` di F-11 dan `revoked` di F-09.
 */
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ reauth?: string }>;
}) {
  const { reauth } = await searchParams;

  const result = await loadApi(() => currentUser());

  if (!result.ok && result.unauthorized && reauth !== "1") {
    redirect(reauthPath(`${ROUTES.account}?reauth=1`));
  }

  if (!result.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Akun</h1>
        <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {result.message}
        </p>
      </div>
    );
  }

  const user = result.value;

  // Peran yang punya rumah tidak perlu berhenti di sini.
  if (user.uslo === ROLE_LEARNER || canReachAuthoring(user.uslo)) redirect(roleHome(user.uslo));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Akun</h1>
        <p className="mt-1 text-sm text-slate-600">
          {user.person.trim() !== "" ? user.person : user.email}
        </p>
      </div>

      <section className="rounded-md border border-slate-200 bg-white p-4">
        <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-slate-500">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-slate-500">Peran</dt>
          <dd>
            {roleLabel(user.uslo)} (<code>uslo: {user.uslo}</code>)
          </dd>
        </dl>

        <div className="mt-4 rounded bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {user.uslo === ROLE_NONE ? (
            <p>
              Akun ini tidak memiliki baris <code>user_roles</code>, sehingga backend menolak
              setiap endpoint learner maupun penyusun dengan <code>403</code>. Login sendiri
              berhasil — yang kurang adalah datanya, bukan kredensialnya. Hubungi admin untuk
              menambahkan perannya.
            </p>
          ) : user.uslo === ROLE_INSTRUCTOR ? (
            <div className="space-y-2">
              <p>
                Peran Instruktur memegang <code>QUIZ_WRITE</code> dan{" "}
                <code>CONTENT_ITEM_WRITE</code> — Anda boleh menyusun. Yang tidak dimiliki peran
                ini adalah <code>CATALOG_PROGRAM_READ</code>, izin untuk membaca daftar program
                version.
              </p>
              <p>
                Tanpa itu, <code>program_version_id</code> tidak dapat ditemukan, dan tanpa
                nomor itu <code>content_item_id</code> pun tak terjangkau. Boleh menulis, tetapi
                tidak ada yang dapat ditemukan untuk ditulisi — jadi halaman penyusun akan
                berisi tautan yang seluruhnya berujung <code>403</code>.
              </p>
            </div>
          ) : (
            <p>
              Prototipe ini mencakup alur learner dan kerangka penyusun. Peran{" "}
              {roleLabel(user.uslo)} belum punya alur di sini, dan izinnya tidak disebutkan di
              dokumentasi backend — jadi tidak ditebak.
            </p>
          )}
        </div>
      </section>

      <p className="text-sm">
        <Link href={ROUTES.verify} className="underline">
          Verifikasi sertifikat
        </Link>{" "}
        tetap dapat dibuka siapa pun, termasuk tanpa login.
      </p>
    </div>
  );
}
