/** Bentuk data dari `docs/api-contract.md`. */

/** id peran: 1 Admin · 2 Moderator · 3 Instruktur · 4 Learner · 5 Affiliator. */
export const ROLE_LEARNER = 4;

/**
 * Pengguna tanpa baris di tabel `user_roles`.
 *
 * Sejak refaktor `454ed1f`, akun seperti ini **tetap berhasil login** — token
 * terbit normal — lalu ditolak `403` oleh `require_known_role()` di setiap
 * endpoint learner. Gejalanya terbaca seperti frontend rusak, padahal datanya
 * yang kurang.
 *
 * Klien tidak menolak login karena nilai ini; menolak di sini berarti klien
 * menjadi penjaga (H5). Konstanta ini ada agar kondisinya punya nama saat
 * didiagnosis.
 */
export const ROLE_NONE = 0;

export type AuthUser = {
  user_id: number;
  /**
   * Dirangkai backend dari `first_name` + `last_name`, sehingga dapat berupa
   * **string kosong** bila profil belum terisi. Jangan diandalkan sebagai label
   * yang selalu ada — sediakan cadangan bila dirender.
   */
  person: string;
  email: string;
  /** Dari tabel `user_roles`. `0` berarti tanpa peran — lihat `ROLE_NONE`. */
  uslo: number;
  /** Selalu `0` di skema baru; pemicunya tidak mungkin ada lagi. */
  defpassword: number;
  info: {
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    occupation: string | null;
    institution: string | null;
    birthday: string | null;
    updated_at: string | null;
  };
};

/**
 * `data` dari `POST /auth/login` — profil pengguna plus pasangan token.
 *
 * Catatan: `GET /auth/me` mengembalikan bentuk yang sama **tanpa**
 * `refresh_token`; `user_sessions` hanya menyimpan hash-nya. Karena itu
 * `AuthUser` — bukan tipe ini — yang benar untuk respons `/auth/me`.
 */
export type LoginData = AuthUser & {
  access_token: string;
  refresh_token: string;
  /** epoch detik */
  expired_at: number;
};

/**
 * `data` dari `POST /auth/refresh_token`.
 *
 * `refresh_token` wajib sejak F-08: kontraknya sudah terverifikasi dari kode
 * backend — responsnya beramplop dan selalu memuat token baru hasil rotasi.
 *
 * Meski begitu, `refresh.ts` tetap memeriksa nilainya saat runtime. Tipe hanya
 * berlaku saat kompilasi, dan medan ini gagal tanpa bersuara: menyimpan
 * `undefined` berarti sesi mati pada siklus refresh berikutnya.
 */
export type RefreshData = {
  access_token: string;
  expired_at: number;
  refresh_token: string;
};

// --- Alur learner (F-02) ---

/**
 * Satu baris dari `GET /enrollment/mine`.
 *
 * `program_id` di sini milik skema baru dan sengaja tidak dapat dipetakan ke
 * `program_id` endpoint `/student/*` lama (ADR-006). Jangan dikorelasikan.
 */
export type EnrollmentSummary = {
  enrollment_id: number;
  cohort_id: number;
  cohort_name: string;
  program_id: number;
  program_title: string;
  status: string;
};

export type ContentKind = "lesson" | "quiz" | "assignment" | "live_session";

export type CurriculumContent = {
  content_item_id: number;
  kind: ContentKind;
  title: string;
  position: number;
  is_graded: boolean;
};

export type CurriculumModule = {
  module_id: number;
  title: string;
  position: number;
  contents: CurriculumContent[];
};

/**
 * `missing_prerequisites` opsional: kontrak hanya mencontohkan kasus terkunci,
 * dan belum memastikan apakah konten tanpa prasyarat mengirim array kosong
 * atau menghilangkan fieldnya.
 */
export type LockStatus = {
  locked: boolean;
  missing_prerequisites?: string[];
};

// --- Detail konten (F-10) ---

/**
 * Respons `GET /content_sidecar`.
 *
 * `sidecar` sengaja `unknown`: isinya berbeda untuk tiap `kind`, OpenAPI tidak
 * mendeklarasikan bentuknya sama sekali, dan `live_session` belum pernah
 * teramati. Bentuk yang sudah terlihat pada 2026-08-07 tercatat di
 * `docs/api-contract.md`.
 */
export type ContentSidecar = {
  content_item_id: number;
  kind: ContentKind;
  title: string;
  /** `false` berarti konten ada tetapi sidecar-nya belum diisi — bukan galat. */
  configured: boolean;
  sidecar: unknown;
};

// --- Pengerjaan kuis (F-03) ---

export type QuestionKind = "single_choice" | "multi_choice" | "essay";

export type QuizOption = {
  id: number;
  body: string;
};

/**
 * Perhatikan yang **tidak** ada di sini: `is_correct`, kunci jawaban, atau
 * penanda benar/salah dalam bentuk apa pun. Backend memang tidak pernah
 * mengirimkannya (C3/T-03), dan menambahkannya ke tipe ini akan mengundang
 * penilaian di sisi klien.
 */
export type QuizQuestion = {
  question_version_id: number;
  stem: string;
  kind: QuestionKind;
  options?: QuizOption[];
};

export type QuizAttemptStart = {
  quiz_attempt_id: number;
  attempt_no: number;
  /** Timestamp naif dari server — lihat `src/lib/datetime.ts`. */
  expires_at: string;
  questions: QuizQuestion[];
};

export type QuizAnswer =
  | { question_version_id: number; selected_option_id: number }
  | { question_version_id: number; essay_text: string };

export type QuizSubmitResult = {
  quiz_attempt_id: number;
  status: string;
  score: number;
  passed: boolean;
  /** Bentuknya `{...}` di kontrak; ditampilkan pada F-04, bukan di sini. */
  final_grade?: unknown;
};

// --- Nilai akhir & sertifikat (F-04) ---

/**
 * Satu komponen di dalam `breakdown` milik `GET /final_grade`.
 *
 * Bentuk ini diketahui sejak F-08 dari `app/service/grading_engine.py`, tetapi
 * belum pernah dilihat langsung dari respons sungguhan. Karena itu ia dipakai
 * lewat type guard di `breakdown-table.tsx`, bukan sebagai anotasi pada
 * `FinalGrade.breakdown` — yang tetap `unknown`.
 *
 * `source_kind` dan `content_item_ids` ditandai opsional agar ketiadaannya
 * tidak menjatuhkan seluruh tabel; keduanya memperkaya, bukan menjadi kolom.
 */
export type GradeBreakdownComponent = {
  label: string;
  /** `null` bila komponen menunjuk konten yang tidak dapat dinilai. */
  source_kind?: string | null;
  /**
   * Satuannya tidak dinyatakan kontrak. Respons hidup 2026-08-07 memuat 70 dan
   * 30, yang mengesankan persen — tetapi itu satu sampel, jadi nilainya
   * ditampilkan mentah tanpa label satuan.
   */
  weight: number;
  /** Praktis selalu satu elemen sejak migrasi 0015 — tetapi tidak dijamin. */
  content_item_ids?: number[];
  /**
   * Skor komponen, dan di sinilah dua sumber saling bertentangan.
   *
   * Deskripsi `grading_engine.py` di backlog menyebut `component_score`,
   * sementara respons hidup 2026-08-07 mengirim `score`. Keduanya diterima
   * karena masing-masing punya bukti dan biayanya hanya satu cabang; mana yang
   * keliru belum dapat dipastikan dari repo ini.
   *
   * Keduanya **nullable**: pada respons hidup nilainya `null` untuk komponen
   * yang belum punya nilai.
   */
  score?: number | null;
  component_score?: number | null;
  weighted_score: number;
  /**
   * Ada di respons hidup, tidak ada di kontrak, dan artinya belum diketahui.
   * Ditampilkan dengan nama medannya sendiri — memberi label karangan pada
   * sesuatu yang tidak dipahami lebih buruk daripada menampilkannya mentah.
   */
  computed?: boolean;
};

export type FinalGrade = {
  enrollment_id: number;
  score: number;
  passed: boolean;
  /**
   * Sengaja `unknown`, bukan bentuk karangan.
   *
   * Kontrak menuliskannya harfiah sebagai `{ ... }` dan menandainya belum
   * terverifikasi. Tipe `unknown` memaksa penampilnya menangani apa pun yang
   * datang, alih-alih memberi rasa aman palsu lewat bentuk yang ditebak.
   */
  breakdown: unknown;
  /** Timestamp naif — lihat `src/lib/datetime.ts`. */
  computed_at: string;
  /** `true` berarti sumbernya berubah dan perhitungan ulang belum berjalan. */
  stale: boolean;
};

export type CertificateClaimResult = {
  certificate_id: number;
  serial: string;
  cert_type: string;
  final_score: number;
};

// --- Verifikasi publik (F-05) ---

/**
 * Respons `GET /certificate/verify` — endpoint tanpa autentikasi.
 *
 * Daftar medan ini sengaja pendek (M11): tidak ada `enrollment_id`,
 * `final_score`, `file_key`, maupun `revoke_reason`. Endpoint publik yang lama
 * membuka data pribadi dan `cert_id`-nya mudah ditebak.
 *
 * Tipe ini juga berfungsi sebagai batas: halaman verifikasi tidak boleh
 * menampilkan apa pun di luar medan-medan berikut.
 */
export type CertificateVerification = {
  serial: string;
  cert_type: string;
  program_title: string;
  learner_name: string;
  /** Timestamp naif — lihat `src/lib/datetime.ts`. */
  issued_at: string;
  valid: boolean;
};
