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
