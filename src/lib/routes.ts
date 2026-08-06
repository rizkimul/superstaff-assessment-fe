/** Path halaman, di satu tempat agar proxy dan halaman tidak saling menyimpang. */
export const ROUTES = {
  login: "/login",
  classes: "/classes",
  classDetail: (enrollmentId: number | string) => `/classes/${enrollmentId}`,
  quiz: (enrollmentId: number | string, contentItemId: number | string) =>
    `/classes/${enrollmentId}/quiz/${contentItemId}`,
  grade: (enrollmentId: number | string) => `/classes/${enrollmentId}/grade`,
  /** Halaman verifikasi sertifikat publik — dibangun di F-05. */
  verify: "/verify",
} as const;

/**
 * Awalan path yang boleh diakses tanpa sesi.
 *
 * Ditulis sebagai daftar-izin: apa pun yang tidak tercantum di sini otomatis
 * butuh login. Kebalikannya — daftar-tolak — akan membuat setiap halaman baru
 * terbuka secara bawaan, dan lupa mendaftarkannya berakibat kebocoran diam-diam.
 */
export const PUBLIC_PREFIXES: readonly string[] = [
  ROUTES.login,
  ROUTES.verify,
  "/api/auth", // login, logout, dan refresh mengelola cookienya sendiri
];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
