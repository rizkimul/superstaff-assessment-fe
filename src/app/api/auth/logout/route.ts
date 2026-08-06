import { NextResponse } from "next/server";

import { clearSession } from "@/lib/auth/session-store";
import { ROUTES } from "@/lib/routes";

/**
 * Keluar cukup dengan menghapus cookie: token tidak pernah punya salinan lain
 * di sisi klien, jadi tidak ada `localStorage` yang perlu dibersihkan (H12).
 *
 * Hanya menerima POST. Kalau GET diizinkan, sebuah `<img src="/api/auth/logout">`
 * di situs mana pun bisa memaksa pengguna keluar.
 */
export async function POST() {
  await clearSession();
  return NextResponse.json({ redirectTo: ROUTES.login });
}
