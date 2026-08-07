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
 * Dapatkah peran ini **mencapai** alur penyusunan — bukan bolehkah ia menulis.
 *
 * Bedanya halus dan justru itu sebabnya ada di nama. Instruktur memang memegang
 * `QUIZ_WRITE` dan `CONTENT_ITEM_WRITE`; ia boleh menulis. Yang tidak dimilikinya
 * adalah `CATALOG_PROGRAM_READ`, sehingga ia tidak dapat menemukan satu pun
 * `program_version_id` — dan tanpa itu, `content_item_id` pun tak terjangkau.
 * Ia boleh menulis, tetapi tidak dapat menemukan apa pun untuk ditulisi.
 *
 * Dikonfirmasi terhadap backend 2026-08-07: `GET /program_version`,
 * `GET /question/list`, dan `GET /quiz/list` membalas `403 Access Denied` untuk
 * peran non-Admin.
 *
 * Nama sebelumnya `canAuthor()` — diganti karena mengembalikan `false` untuk
 * Instruktur di bawah nama itu akan menanamkan kekeliruan: pembaca berikutnya
 * menyimpulkan Instruktur tidak boleh menyusun.
 */
export function canReachAuthoring(uslo: number): boolean {
  return uslo === ROLE_ADMIN;
}

/**
 * `GRADING_SCHEME_MANAGE` hanya milik Admin.
 *
 * Setelah F-16, hanya Admin yang mencapai `/manage` sama sekali, sehingga
 * penyaring ini praktis selalu bernilai `true` di sana. Dipertahankan karena ia
 * mengkodekan fakta izin yang tetap berlaku: bila suatu saat Instruktur
 * memperoleh `CATALOG_PROGRAM_READ`, penyaringnya langsung bekerja tanpa ada
 * yang perlu ingat menambahkannya kembali.
 */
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
  if (canReachAuthoring(uslo)) return ROUTES.manage;

  // Termasuk Instruktur sejak F-16: ia boleh menulis tetapi tidak dapat
  // menemukan apa pun untuk ditulisi, jadi `/manage` hanya akan berisi tautan
  // yang berujung 403. Halaman yang menjelaskan lebih berguna.
  return ROUTES.account;
}
