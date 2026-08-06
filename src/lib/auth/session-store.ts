import "server-only";

import { cookies, headers } from "next/headers";

import {
  ACCESS_TOKEN_HEADER,
  CLEARED_SESSION_COOKIE_OPTIONS,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  parseSession,
  serializeSession,
  type Session,
} from "./session";

/**
 * Akses sesi untuk Server Component, Server Action, dan route handler.
 *
 * `import "server-only"` membuat build gagal bila berkas ini sampai terimpor
 * dari komponen klien — pagar agar token tidak pernah bocor ke bundel browser.
 */

export async function readSession(): Promise<Session | null> {
  const store = await cookies();
  return parseSession(store.get(SESSION_COOKIE)?.value);
}

/**
 * Access token untuk permintaan pada siklus ini.
 *
 * Diambil dari header titipan proxy lebih dulu: bila proxy baru saja
 * me-refresh, cookie pada permintaan ini masih memuat token lama, sementara
 * header sudah memuat yang baru.
 */
export async function readAccessToken(): Promise<string | null> {
  const fresh = (await headers()).get(ACCESS_TOKEN_HEADER);
  if (fresh) return fresh;

  return (await readSession())?.access_token ?? null;
}

/**
 * Hanya boleh dipanggil dari route handler atau Server Action. Server
 * Component tidak diizinkan menulis cookie oleh Next — itulah sebabnya
 * refresh rutin dikerjakan proxy, bukan di tengah render halaman.
 */
export async function writeSession(session: Session): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, serializeSession(session), SESSION_COOKIE_OPTIONS);
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", CLEARED_SESSION_COOKIE_OPTIONS);
}
