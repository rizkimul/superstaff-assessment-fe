import { NextResponse } from "next/server";

import { apiRequest } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { clearSession, readSession } from "@/lib/auth/session-store";
import { ROUTES } from "@/lib/routes";

/**
 * Backend yang menggantung menghalangi keluar sama efektifnya dengan backend
 * yang menolak — bentuknya berbeda, akibatnya sama: tombol Keluar berputar
 * tanpa henti. Lewat batas ini, pencabutan dianggap gagal dan proses keluar
 * tetap berjalan.
 */
const REVOKE_TIMEOUT_MS = 5_000;

async function revokeBackendSession(refreshToken: string): Promise<boolean> {
  try {
    await apiRequest<null>(endpoints.logout(), {
      method: "POST",
      body: { refresh_token: refreshToken },
      signal: AbortSignal.timeout(REVOKE_TIMEOUT_MS),
    });

    return true;
  } catch (error) {
    // Hanya pesan galatnya. Refresh token tidak boleh masuk log — log berpindah
    // tangan, terkirim ke layanan pihak ketiga, dan bertahan lebih lama daripada
    // sesi yang barusan dicabut.
    console.error(
      "[logout] pencabutan sesi di backend gagal:",
      error instanceof Error ? error.message : String(error),
    );

    return false;
  }
}

/**
 * Keluar: cabut sesi di backend, lalu hapus cookie.
 *
 * Sebelum F-09, handler ini hanya menghapus cookie — dan menghapus cookie hanya
 * **melupakan** refresh token, tidak mematikannya. Barisnya tetap hidup di
 * `user_sessions` sampai kedaluwarsa sendiri. Repo ini berdiri di atas klaim
 * "token ditangani benar" (H12); sesi yang masih hidup setelah keluar adalah
 * lubang di klaim yang sama.
 *
 * Pencabutannya bersifat usaha terbaik. Bila backend menolak atau tidak
 * menjawab, cookie **tetap** dihapus: pengguna yang terjebak dalam keadaan masuk
 * lebih buruk daripada sesi yang tertinggal di server, karena tokennya masih
 * ada di peramban.
 *
 * Hanya menerima POST. Kalau GET diizinkan, sebuah `<img src="/api/auth/logout">`
 * di situs mana pun bisa memaksa pengguna keluar.
 */
export async function POST() {
  const session = await readSession();

  // `null` = tidak ada sesi untuk dicabut, berbeda dari `false` yang berarti
  // percobaan pencabutan gagal.
  const revoked: boolean | null = session
    ? await revokeBackendSession(session.refresh_token)
    : null;

  // Di luar percabangan mana pun: apa pun hasil di atas, sesi di peramban
  // berakhir di sini. Tidak ada salinan token lain yang perlu dibersihkan —
  // tidak pernah ada yang menyentuh localStorage (H12).
  await clearSession();

  return NextResponse.json({ redirectTo: ROUTES.login, revoked });
}
