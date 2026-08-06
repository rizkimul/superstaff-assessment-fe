import { LogoutButton } from "./logout-button";

/**
 * Kerangka halaman terautentikasi.
 *
 * Layout ini tidak memeriksa sesi. Penjagaannya ada di `src/proxy.ts`, satu
 * tempat untuk seluruh rute — pemeriksaan yang tersebar di tiap layout mudah
 * terlewat saat halaman baru ditambahkan.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <span className="text-sm font-semibold">Prototipe LMS</span>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">{children}</main>
    </div>
  );
}
