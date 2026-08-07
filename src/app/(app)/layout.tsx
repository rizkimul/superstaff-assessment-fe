import Link from "next/link";

import { loadApi } from "@/lib/api/result";
import { currentUser } from "@/lib/api/server";
import { ROLE_NONE, canReachAuthoring, roleLabel } from "@/lib/auth/roles";
import { ROUTES } from "@/lib/routes";

import { LogoutButton } from "./logout-button";

/**
 * Kerangka halaman terautentikasi.
 *
 * Layout ini tidak memeriksa sesi. Penjagaannya ada di `src/proxy.ts`, satu
 * tempat untuk seluruh rute — pemeriksaan yang tersebar di tiap layout mudah
 * terlewat saat halaman baru ditambahkan.
 *
 * Peran diambil di sini agar navigasinya jujur tentang apa yang dapat
 * dijangkau. Menyembunyikan tautan **bukan** kontrol keamanan — backend tetap
 * penjaganya, dan membuka URL-nya langsung tetap berujung pada penolakan
 * backend yang ditampilkan apa adanya.
 *
 * Kegagalan mengambil peran tidak menggagalkan halaman: navigasinya menyusut ke
 * bentuk paling sederhana dan halaman di dalamnya tetap dirender. Layout yang
 * mengalihkan sendiri berisiko membuat lingkaran, karena ia membungkus semua
 * halaman termasuk tujuan pengalihannya.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const result = await loadApi(() => currentUser());
  const user = result.ok ? result.value : null;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-sm font-semibold">Prototipe LMS</span>

            {user && user.uslo !== ROLE_NONE ? (
              <nav className="flex items-center gap-3 text-sm text-slate-600">
                <Link href={ROUTES.classes} className="hover:underline">
                  Kelas saya
                </Link>
                {canReachAuthoring(user.uslo) ? (
                  <Link href={ROUTES.manage} className="hover:underline">
                    Kelola
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <span className="text-xs text-slate-500">
                {user.person.trim() !== "" ? user.person : user.email} · {roleLabel(user.uslo)}
              </span>
            ) : null}
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Tanpa keterangan ini, akun tanpa peran akan melihat `403` di setiap
          halaman dan menyimpulkan frontend-nya rusak — gejala yang menunjuk ke
          tempat yang salah, persis yang dicatat sebagai risiko di F-08. */}
      {user && user.uslo === ROLE_NONE ? (
        <div className="border-b border-amber-200 bg-amber-50">
          <p className="mx-auto max-w-3xl px-6 py-3 text-sm text-amber-900">
            Akun ini tidak memiliki peran (<code>uslo: 0</code>), sehingga backend menolak setiap
            endpoint learner maupun penyusun. Yang gagal adalah datanya, bukan halamannya —
            hubungi admin untuk menambahkan baris <code>user_roles</code>.
          </p>
        </div>
      ) : null}

      <main className="mx-auto max-w-3xl px-6 py-8">{children}</main>
    </div>
  );
}
