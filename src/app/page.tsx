import { redirect } from "next/navigation";

import { loadApi } from "@/lib/api/result";
import { currentUser } from "@/lib/api/server";
import { roleHome } from "@/lib/auth/roles";
import { readSession } from "@/lib/auth/session-store";
import { ROUTES } from "@/lib/routes";

export default async function HomePage() {
  const session = await readSession();
  if (!session) redirect(ROUTES.login);

  // Peran diambil dari backend, bukan dari cookie — lihat `currentUser()`.
  const result = await loadApi(() => currentUser());

  // `redirect()` bekerja dengan melempar, jadi harus di luar `try` — itulah
  // sebabnya `loadApi` mengubah galat menjadi nilai.
  //
  // Bila peran tidak terbaca, jatuh ke daftar kelas: itu tujuan mayoritas
  // pengguna, dan halamannya sendiri menampilkan penolakan backend apa adanya
  // bila ternyata akun ini tidak berhak.
  redirect(result.ok ? roleHome(result.value.uslo) : ROUTES.classes);
}
