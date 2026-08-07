import { NextResponse, type NextRequest } from "next/server";

import { refreshSession } from "@/lib/auth/refresh";
import {
  ACCESS_TOKEN_HEADER,
  CLEARED_SESSION_COOKIE_OPTIONS,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  isExpiring,
  parseSession,
  serializeSession,
  type Session,
} from "@/lib/auth/session";
import { ROUTES, isPublicPath, isSessionManagedPath } from "@/lib/routes";

/**
 * Berkas ini berjalan sebelum setiap permintaan mencapai halaman atau route
 * handler. Di Next 16 konvensinya bernama `proxy`; sebelumnya `middleware`.
 *
 * Dua tugasnya:
 *
 * 1. Memperbarui access token yang hampir kedaluwarsa, lalu menuliskan sesi
 *    baru ke cookie respons.
 * 2. Menolak permintaan tanpa sesi pada halaman yang butuh login.
 *
 * Kenapa refresh dikerjakan di sini dan bukan saat halaman dirender: Server
 * Component tidak diizinkan menulis cookie di Next. Bila refresh terjadi di
 * tengah render, refresh token hasil rotasi tidak bisa disimpan, sementara
 * yang lama sudah dimatikan backend (T-07/H7) — permintaan berikutnya pasti
 * gagal dan pengguna terlempar ke login. Di sini cookie masih bisa ditulis.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  let session = parseSession(request.cookies.get(SESSION_COOKIE)?.value);
  let rotated: Session | null = null;
  let refreshRejected = false;

  // Rute di bawah `/api/auth` mengelola tokennya sendiri; me-refresh lebih dulu
  // justru merusaknya — terutama keluar, yang mengirim refresh token ke backend
  // untuk dicabut dan akan gagal bila token itu baru saja dirotasi (F-15).
  const managesOwnSession = isSessionManagedPath(pathname);

  if (session && !managesOwnSession && isExpiring(session, Math.floor(Date.now() / 1000))) {
    try {
      rotated = await refreshSession(session);
      session = rotated;
    } catch {
      // Refresh token ikut mati atau ditolak. Sesi diperlakukan sebagai tidak
      // ada; galatnya tidak ditampilkan karena ini jalur normal sesi berakhir.
      session = null;
      refreshRejected = true;
    }
  }

  if (!session && !isPublicPath(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = ROUTES.login;
    target.search = "";
    // Setelah masuk, pengguna kembali ke halaman yang tadi dituju.
    target.searchParams.set("next", `${pathname}${search}`);
    if (refreshRejected) target.searchParams.set("reason", "expired");

    const redirect = NextResponse.redirect(target);
    if (refreshRejected) {
      redirect.cookies.set(SESSION_COOKIE, "", CLEARED_SESSION_COOKIE_OPTIONS);
    }
    return redirect;
  }

  if (session && pathname === ROUTES.login) {
    const target = request.nextUrl.clone();
    target.pathname = ROUTES.classes;
    target.search = "";
    return NextResponse.redirect(target);
  }

  const forwardedHeaders = new Headers(request.headers);

  // Header ini dipercaya oleh kode server sebagai sumber access token, jadi
  // titipan dari luar harus dibuang lebih dulu — tanpa baris ini, siapa pun
  // dapat mengirimkannya sendiri dan memilih token yang dipakai server.
  forwardedHeaders.delete(ACCESS_TOKEN_HEADER);
  if (session) forwardedHeaders.set(ACCESS_TOKEN_HEADER, session.access_token);

  const response = NextResponse.next({ request: { headers: forwardedHeaders } });

  if (rotated) {
    response.cookies.set(SESSION_COOKIE, serializeSession(rotated), SESSION_COOKIE_OPTIONS);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
