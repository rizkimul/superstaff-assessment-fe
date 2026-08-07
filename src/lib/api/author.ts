import type { CurriculumContent, QuestionKind } from "./types";

/**
 * Tipe untuk alur penyusun (F-13/F-14).
 *
 * Berkas ini terpisah dari `types.ts` dengan sengaja, dan pemisahannya akan
 * berarti mulai tahap B: respons detail soal **memuat kunci jawaban**
 * (`options[].is_correct`). Menaruhnya di modul yang sama dengan `QuizQuestion`
 * milik learner akan membuat kunci itu tersedia satu impor saja dari halaman
 * yang justru tidak boleh melihatnya.
 *
 * Aturannya: apa pun di berkas ini hanya boleh diimpor dari
 * `src/app/(app)/manage/**`. Kalau sebuah modul tidak boleh melakukan sesuatu,
 * usahakan ia tidak punya aksesnya sama sekali — pola yang sama dengan halaman
 * `/verify` di F-05 yang memakai `apiRequest`, bukan `callApi`.
 */

export type ProgramVersionSummary = {
  program_version_id: number;
  program_id: number;
  program_title: string;
  version_no: number;
  /** mis. `"published"`, `"draft"` — nilai lengkapnya tidak didokumentasikan. */
  status: string;
  module_count: number;
};

/**
 * Konten pada kurikulum penyusun: sama dengan milik learner, ditambah
 * `configured` — apakah sidecar-nya sudah diisi. Ditandai opsional karena
 * bentuk ini diamati dari respons hidup, bukan dari OpenAPI.
 */
export type AuthorCurriculumContent = CurriculumContent & {
  configured?: boolean;
};

export type AuthorCurriculumModule = {
  module_id: number;
  title: string;
  position: number;
  contents: AuthorCurriculumContent[];
};

/**
 * Satu baris `GET /question/list`.
 *
 * Perhatikan yang **tidak** ada: `options`, apalagi `is_correct`. Daftar ini
 * aman ditampilkan sebagai ringkasan; kunci jawabannya baru muncul pada detail.
 *
 * `latest_published_version_id` bernilai `null` untuk soal yang belum pernah
 * diterbitkan — itu informasi, bukan ketiadaan informasi.
 */
export type QuestionSummary = {
  question_id: number;
  status: string;
  version_count: number;
  latest_published_version_id: number | null;
  latest_published_version_no: number | null;
  kind: QuestionKind;
  stem: string;
};

export type QuizSummary = {
  quiz_id: number;
  title: string;
  version_count: number;
  latest_published_version_id: number | null;
  latest_published_version_no: number | null;
};
