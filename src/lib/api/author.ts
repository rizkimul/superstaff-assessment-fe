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

/**
 * Opsi jawaban sisi penyusun — **memuat kunci jawaban**.
 *
 * Ini tipe yang membuat berkas ini ada. Padanan learner-nya, `QuizOption` di
 * `types.ts`, hanya punya `id` dan `body`; backend memang tidak pernah
 * mengirim `is_correct` pada `quiz_attempt/start` (C3).
 */
export type AuthorQuestionOption = {
  option_id: number;
  body: string;
  is_correct: boolean;
  position: number;
};

export type AuthorQuestionVersion = {
  question_version_id: number;
  version_no: number;
  stem: string;
  kind: QuestionKind;
  word_limit: number | null;
  /** `null` = masih draft. Versi terbit tidak dapat disunting (ADR-003). */
  published_at: string | null;
  options: AuthorQuestionOption[];
};

/** Respons `GET /question?question_id=` — tanpa amplop. */
export type AuthorQuestionDetail = {
  question_id: number;
  status: string;
  versions: AuthorQuestionVersion[];
};

/**
 * Respons `POST /question` dan `POST /question/version` — keduanya `201` dengan
 * bentuk yang sama: soal beserta versi yang baru dibuat, digabung datar.
 */
export type QuestionVersionCreated = AuthorQuestionVersion & {
  question_id: number;
  status: string;
};

/** Badan permintaan untuk membuat soal atau menambah versinya. */
export type QuestionDraft = {
  stem: string;
  kind: QuestionKind;
  word_limit?: number | null;
  options?: Array<{ body: string; is_correct: boolean; position: number }>;
};

export type QuizSummary = {
  quiz_id: number;
  title: string;
  version_count: number;
  latest_published_version_id: number | null;
  latest_published_version_no: number | null;
};

/**
 * Satu item di dalam versi kuis.
 *
 * Perhatikan: `stem` dan `kind` ikut, tetapi **tidak ada `options` maupun
 * `is_correct`**. Detail kuis memang tidak membawa kunci jawaban — diverifikasi
 * pada respons hidup 2026-08-07.
 */
export type AuthorQuizItem = {
  quiz_version_item_id: number;
  question_version_id: number;
  stem: string;
  kind: QuestionKind;
  position: number;
  weight: number;
};

export type AuthorQuizVersion = {
  quiz_version_id: number;
  version_no: number;
  /** `"draft"` atau `"published"`. */
  status: string;
  published_at: string | null;
  items: AuthorQuizItem[];
};

/** Respons `GET /quiz?quiz_id=` — tanpa amplop. */
export type AuthorQuizDetail = {
  quiz_id: number;
  title: string;
  description: string | null;
  versions: AuthorQuizVersion[];
};

/** `POST /quiz` → `201`; versi pertamanya ikut dibuat. */
export type QuizCreated = {
  quiz_id: number;
  title: string;
  quiz_version_id: number;
  version_no: number;
  status: string;
};

/** `POST /quiz/version?quiz_id=` → `201`. Badan permintaannya kosong. */
export type QuizVersionCreated = {
  quiz_id: number;
  quiz_version_id: number;
  version_no: number;
  status: string;
};

/** `POST /quiz/item` → `201`. */
export type QuizItemAdded = {
  quiz_version_item_id: number;
  quiz_version_id: number;
  question_version_id: number;
  position: number;
  weight: number;
  total_item_weight: number;
};

/** `POST /quiz/publish` → `200`. */
export type QuizPublished = {
  quiz_id: number;
  quiz_version_id: number;
  status: string;
  published_at: string | null;
  item_count: number;
};
