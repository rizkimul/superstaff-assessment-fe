/** Bentuk data dari `docs/api-contract.md`. Hanya yang dipakai F-01. */

/** id peran: 1 Admin · 2 Moderator · 3 Instruktur · 4 Learner · 5 Affiliator. */
export const ROLE_LEARNER = 4;

export type AuthUser = {
  user_id: number;
  person: string;
  email: string;
  uslo: number;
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

/** `data` dari `POST /auth/login` — profil pengguna plus pasangan token. */
export type LoginData = AuthUser & {
  access_token: string;
  refresh_token: string;
  /** epoch detik */
  expired_at: number;
};

/**
 * `data` dari `POST /auth/refresh_token`.
 *
 * `refresh_token` ditandai opsional dengan sengaja: kontrak tidak memastikan
 * apakah nilai baru ikut dikirim, dan `docs/api-contract.md` menandainya
 * sebagai belum terverifikasi. Tipe ini memaksa kode memikirkan kedua
 * kemungkinan alih-alih mengasumsikan salah satunya.
 */
export type RefreshData = {
  access_token: string;
  expired_at: number;
  refresh_token?: string;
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
