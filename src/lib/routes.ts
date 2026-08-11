/** Path halaman, di satu tempat agar proxy dan halaman tidak saling menyimpang. */
export const ROUTES = {
  login: "/login",
  classes: "/classes",
  classDetail: (enrollmentId: number | string) => `/classes/${enrollmentId}`,
  quiz: (enrollmentId: number | string, contentItemId: number | string) =>
    `/classes/${enrollmentId}/quiz/${contentItemId}`,
  grade: (enrollmentId: number | string) => `/classes/${enrollmentId}/grade`,
  /** Detail konten non-kuis; kuis punya halamannya sendiri lewat `quiz()`. */
  content: (enrollmentId: number | string, contentItemId: number | string) =>
    `/classes/${enrollmentId}/content/${contentItemId}`,
  /** Kerangka penyusun — Admin saja sejak F-16. */
  manage: "/manage",
  managePrograms: "/manage/programs",
  manageProgramDetail: (programVersionId: number | string) =>
    `/manage/programs/${programVersionId}`,
  manageQuestions: "/manage/questions",
  manageQuestionNew: "/manage/questions/new",
  manageQuestionDetail: (questionId: number | string) => `/manage/questions/${questionId}`,
  manageQuizzes: "/manage/quizzes",
  manageQuizNew: "/manage/quizzes/new",
  manageQuizDetail: (quizId: number | string) => `/manage/quizzes/${quizId}`,
  /**
   * Skema penilaian tinggal di bawah program version-nya, bukan sebagai rute
   * puncak: tiap komponen menunjuk content item dari kurikulum program version
   * itu, jadi pemilihnya tinggal dipakai ulang alih-alih dibangun dua kali.
   */
  manageGradingScheme: (programVersionId: number | string) =>
    `/manage/programs/${programVersionId}/grading`,
  /** Keterangan untuk peran yang tidak punya halaman awal di prototipe ini. */
  account: "/account",
  /** Halaman verifikasi sertifikat publik, dapat dibuka tanpa login. */
  verify: "/verify",
  // `encodeURIComponent` bukan formalitas: format serial tidak disebut kontrak,
  // jadi ia bisa saja memuat karakter yang bermakna di URL.
  verifyWithSerial: (serial: string) => `/verify?serial=${encodeURIComponent(serial)}`,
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

/**
 * Rute yang mengelola sesinya sendiri, dan karenanya tidak boleh disentuh
 * refresh proaktif di `proxy.ts`.
 *
 * Prinsipnya: proxy me-refresh demi **konsumen** sesi, bukan demi rute yang
 * **mengelola** sesi itu. Ketiganya merugikan bila di-refresh lebih dulu:
 *
 * - `/api/auth/logout` — rotasi tepat sebelum keluar membuat refresh token yang
 *   dikirim ke backend menjadi basi, sehingga pencabutan gagal dan perilakunya
 *   diam-diam kembali seperti sebelum F-09.
 * - `/api/auth/refresh` — handler itu memang bertugas me-refresh. Bila proxy
 *   merotasi lebih dulu, handler membaca cookie permintaan yang sudah mati lalu
 *   menghapus sesi — persis kebalikan dari tujuannya.
 * - `/api/auth/login` — sesi yang sebentar lagi ditimpa tidak perlu diperpanjang.
 */
const SESSION_MANAGED_PREFIX = "/api/auth";

export function isSessionManagedPath(pathname: string): boolean {
  return (
    pathname === SESSION_MANAGED_PREFIX ||
    pathname.startsWith(`${SESSION_MANAGED_PREFIX}/`)
  );
}
