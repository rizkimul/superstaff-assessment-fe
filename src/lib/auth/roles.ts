import { ROUTES } from "@/lib/routes";

/**
 * Peran pengguna dan konsekuensinya pada navigasi.
 *
 * **Tidak satu pun fungsi di sini merupakan kontrol keamanan.** Backend tetap
 * penjaganya, dan tidak ada keputusan otorisasi yang pindah ke klien.
 * Menyembunyikan sebuah tautan hanya membuat layar jujur tentang apa yang dapat
 * dijangkau; siapa pun yang membuka URL-nya langsung tetap dihadapkan pada
 * penolakan backend, dan penolakan itu ditampilkan apa adanya.
 *
 * Yang diselesaikan di sini murni kejelasan: admin yang mendarat di daftar
 * kelas kosong akan menyimpulkan sistemnya rusak.
 */

/** Nilai `uslo` dari tabel `user_roles` (skema baru, pasca-`454ed1f`). */
export const ROLE_NONE = 0;
export const ROLE_ADMIN = 1;
export const ROLE_MODERATOR = 2;
export const ROLE_INSTRUCTOR = 3;
export const ROLE_LEARNER = 4;
export const ROLE_AFFILIATOR = 5;

const ROLE_LABELS: Record<number, string> = {
  [ROLE_NONE]: "tanpa peran",
  [ROLE_ADMIN]: "Admin",
  [ROLE_MODERATOR]: "Moderator",
  [ROLE_INSTRUCTOR]: "Instruktur",
  [ROLE_LEARNER]: "Learner",
  [ROLE_AFFILIATOR]: "Affiliator",
};

export function roleLabel(uslo: number): string {
  return ROLE_LABELS[uslo] ?? `peran tidak dikenal (${uslo})`;
}

/**
 * `QUIZ_WRITE` dan `CONTENT_ITEM_WRITE` dimiliki Instruktur maupun Admin.
 * Moderator dan Affiliator tidak disebut di backlog, jadi tidak ditebak.
 */
export function canAuthor(uslo: number): boolean {
  return uslo === ROLE_ADMIN || uslo === ROLE_INSTRUCTOR;
}

/** `GRADING_SCHEME_MANAGE` hanya milik Admin — Instruktur akan menabrak 403. */
export function canManageGradingScheme(uslo: number): boolean {
  return uslo === ROLE_ADMIN;
}

/**
 * Halaman awal untuk sebuah peran.
 *
 * Peran yang izinnya tidak terdokumentasi diarahkan ke `/account`, bukan
 * ditebak ke salah satu sisi — halaman yang menjelaskan keadaan lebih berguna
 * daripada halaman yang setiap isinya ditolak backend.
 */
export function roleHome(uslo: number): string {
  if (uslo === ROLE_LEARNER) return ROUTES.classes;
  if (canAuthor(uslo)) return ROUTES.manage;

  return ROUTES.account;
}
