/**
 * Bentuk sesi dan aturan cookie-nya.
 *
 * Berkas ini murni — tidak mengimpor `next/headers` — supaya bisa dipakai
 * proxy yang berjalan di Edge runtime maupun route handler di Node runtime.
 */

export const SESSION_COOKIE = "session";

/**
 * Header internal tempat proxy menitipkan access token segar untuk Server
 * Component pada permintaan yang sama.
 */
export const ACCESS_TOKEN_HEADER = "x-internal-access-token";

export type Session = {
  access_token: string;
  refresh_token: string;
  /** epoch detik, dari `expired_at` milik backend. */
  expired_at: number;
};

/**
 * Access dan refresh token disimpan dalam SATU cookie, bukan dua.
 *
 * Setelah refresh, keduanya berubah bersamaan (refresh token dirotasi —
 * T-07/H7). Dua cookie terpisah membuka kemungkinan hanya satu yang tertulis,
 * meninggalkan sesi setengah jadi yang gejalanya sulit dibaca. Satu cookie
 * membuat pembaruan bersifat atomik.
 */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true, // JavaScript klien tidak bisa membacanya sama sekali (H12)
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
} as const;

/** Cookie kedaluwarsa seketika — dipakai saat keluar atau sesi ditolak. */
export const CLEARED_SESSION_COOKIE_OPTIONS = {
  ...SESSION_COOKIE_OPTIONS,
  maxAge: 0,
} as const;

export function serializeSession(session: Session): string {
  return JSON.stringify(session);
}

/**
 * Cookie apa pun dapat rusak atau tertinggal dari versi lama. Nilai yang tidak
 * terbaca diperlakukan sebagai "tidak ada sesi", bukan sebagai galat — hasilnya
 * pengguna diminta masuk lagi, bukan melihat layar error.
 */
export function parseSession(raw: string | undefined): Session | null {
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;

    const { access_token, refresh_token, expired_at } = parsed as Partial<Session>;
    if (typeof access_token !== "string" || access_token === "") return null;
    if (typeof refresh_token !== "string" || refresh_token === "") return null;
    if (typeof expired_at !== "number" || !Number.isFinite(expired_at)) return null;

    return { access_token, refresh_token, expired_at };
  } catch {
    return null;
  }
}

/**
 * Margin 60 detik agar token tidak kedaluwarsa di tengah perjalanan permintaan
 * ke backend, dan agar selisih jam ringan antara server ini dan server backend
 * tidak berubah menjadi login paksa.
 */
const EXPIRY_SKEW_SECONDS = 60;

export function isExpiring(session: Session, nowSeconds: number): boolean {
  return session.expired_at - EXPIRY_SKEW_SECONDS <= nowSeconds;
}
