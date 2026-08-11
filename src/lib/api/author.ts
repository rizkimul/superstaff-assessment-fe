import type { ContentKind, CurriculumContent, QuestionKind } from "./types";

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
 * Satu komponen skema penilaian (F-14).
 *
 * `content_title` dan `content_kind` ikut dikirim backend, jadi daftar komponen
 * dapat menyebut konten yang ditunjuknya tanpa memanggil kurikulum lagi.
 * `source_kind` boleh `null` — komponen yang menunjuk konten tak dapat dinilai;
 * dibedakan tiga keadaan seperti di F-11.
 */
export type GradingComponent = {
  component_id: number;
  content_item_id: number;
  content_title: string;
  content_kind: ContentKind;
  source_kind?: string | null;
  label: string;
  weight: number;
};

/**
 * Skema penilaian sebuah program version.
 *
 * `total_weight`, `remaining_weight`, dan `is_valid` **dihitung backend** dan
 * ditampilkan apa adanya. Menjumlahkan ulang `components[].weight` di layar akan
 * menciptakan sumber kebenaran kedua pada angka yang justru harus dapat
 * disengketakan — aturan yang sama dengan `breakdown` di F-04 dan F-11.
 */
export type GradingScheme = {
  grading_scheme_id: number;
  program_version_id: number;
  pass_threshold: number;
  rounding: string;
  components: GradingComponent[];
  total_weight: number;
  remaining_weight: number;
  is_valid: boolean;
};

/**
 * Respons tulis komponen. Ketiganya membawa ringkasan bobot terbaru, sehingga
 * layar tidak perlu menghitung sendiri akibat sebuah perubahan.
 */
export type GradingComponentWritten = {
  component_id?: number;
  deleted_component_id?: number;
  grading_scheme_id: number;
  total_weight: number;
  remaining_weight: number;
  is_valid: boolean;
};

/**
 * Kuis yang **sedang** terpasang pada sebuah content item, dibaca dari
 * `GET /content_sidecar`.
 *
 * Kurikulum penyusun (T-64) hanya mengirim `configured: bool`, jadi tanpa ini
 * penyusun menekan "Tukar versi" tanpa tahu versi yang sekarang — persis jenis
 * id buta yang F-13 ada untuk menghapus.
 *
 * Tiap medan boleh `null`: bentuk sidecar diamati dari respons hidup (F-10),
 * tidak dideklarasikan OpenAPI, jadi ketidakhadiran sebuah medan adalah
 * kemungkinan nyata dan bukan galat.
 */
export type QuizAttachment = {
  quiz_version_id: number | null;
  time_limit_sec: number | null;
  pass_score: number | null;
  max_attempts: number | null;
  shuffle_questions: boolean | null;
};

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Membaca sidecar `kind: quiz` menjadi `QuizAttachment`.
 *
 * `null` berarti **belum ada kuis terpasang** — dibedakan dari sidecar yang
 * terisi sebagian. `configured: false` bukan galat dan bukan `404` (F-10);
 * ketiganya tetap harus dapat dibedakan di layar.
 */
export function readQuizAttachment(configured: boolean, sidecar: unknown): QuizAttachment | null {
  if (!configured || typeof sidecar !== "object" || sidecar === null) return null;

  const fields = sidecar as Record<string, unknown>;
  return {
    quiz_version_id: numberOrNull(fields.quiz_version_id),
    time_limit_sec: numberOrNull(fields.time_limit_sec),
    pass_score: numberOrNull(fields.pass_score),
    max_attempts: numberOrNull(fields.max_attempts),
    shuffle_questions:
      typeof fields.shuffle_questions === "boolean" ? fields.shuffle_questions : null,
  };
}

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
