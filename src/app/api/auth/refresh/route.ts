import { NextResponse, type NextRequest } from "next/server";

import { refreshSession } from "@/lib/auth/refresh";
import {
  CLEARED_SESSION_COOKIE_OPTIONS,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  parseSession,
  serializeSession,
} from "@/lib/auth/session";
import { ROUTES } from "@/lib/routes";

/**
 * Jalur cadangan untuk kasus yang tidak tertangani refresh proaktif di proxy:
 * backend menolak access token yang menurut `expired_at` masih berlaku
 * (misalnya token dicabut, atau jam kedua server berselisih jauh).
 *
 * Server Component tidak bisa menulis cookie, jadi ia tidak dapat memperbaiki
 * keadaan itu sendiri; yang bisa dilakukannya adalah mengalihkan ke sini.
 * Route handler boleh menulis cookie, lalu mengembalikan pengguna ke halaman
 * asalnya.
 */

/**
 * Hanya path internal yang diterima. Tanpa pemeriksaan ini, tautan seperti
 * `/api/auth/refresh?next=https://situs-jahat` menjadikan halaman kita alat
 * pengalihan terbuka yang tampak tepercaya di mata korban.
 */
function safeNextPath(raw: string | null): string {
  if (!raw) return ROUTES.classes;
  // `//host` dan `/\host` dibaca browser sebagai URL absolut ke domain lain.
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return ROUTES.classes;
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  const session = parseSession(request.cookies.get(SESSION_COOKIE)?.value);

  const toLogin = () => {
    const url = new URL(ROUTES.login, request.url);
    url.searchParams.set("next", next);
    url.searchParams.set("reason", "expired");
    const response = NextResponse.redirect(url);
    response.cookies.set(SESSION_COOKIE, "", CLEARED_SESSION_COOKIE_OPTIONS);
    return response;
  };

  if (!session) return toLogin();

  try {
    const rotated = await refreshSession(session);
    const response = NextResponse.redirect(new URL(next, request.url));
    response.cookies.set(SESSION_COOKIE, serializeSession(rotated), SESSION_COOKIE_OPTIONS);
    return response;
  } catch {
    return toLogin();
  }
}
