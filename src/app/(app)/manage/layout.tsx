import { redirect } from "next/navigation";

import { loadApi } from "@/lib/api/result";
import { currentUser } from "@/lib/api/server";
import { canReachAuthoring, roleHome } from "@/lib/auth/roles";

/**
 * Penjagaan peran untuk seluruh `/manage/**`.
 *
 * Ditaruh di layout, bukan diulang di tiap halaman: sub-halaman baru otomatis
 * terlindungi, dan tidak ada yang perlu ingat menambahkannya. Sebelumnya
 * penjagaan ini hanya ada di `manage/page.tsx`, sehingga `/manage/programs`
 * dan seterusnya akan lolos begitu ditambahkan (F-13 tahap A).
 *
 * Berbeda dari `(app)/layout.tsx` yang sengaja **tidak** mengalihkan: layout
 * itu membungkus tujuan pengalihannya sendiri sehingga berisiko lingkaran.
 * Di sini tujuannya (`/classes`, `/account`) berada di luar `/manage`, jadi
 * aman.
 *
 * Kalau `/auth/me` gagal, tidak ada pengalihan: halaman di dalamnya tetap
 * dirender dan menampilkan penolakan backend-nya sendiri. Menebak peran saat
 * jawabannya tidak diketahui akan mengalihkan orang yang sebenarnya berhak.
 *
 * Ini **bukan** kontrol keamanan — backend tetap penjaganya, dan tiap halaman
 * di dalam memanggil endpointnya tanpa pemeriksaan pendahuluan. `cache()` pada
 * `currentUser()` membuat pemanggilan di sini berbagi permintaan dengan
 * halaman di bawahnya.
 */
export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  const result = await loadApi(() => currentUser());

  if (result.ok && !canReachAuthoring(result.value.uslo)) {
    redirect(roleHome(result.value.uslo));
  }

  return <>{children}</>;
}
