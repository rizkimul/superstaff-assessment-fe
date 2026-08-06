import { ApiError } from "./errors";

/**
 * Hasil pemanggilan API sebagai nilai, bukan lemparan.
 *
 * Alasannya spesifik pada Next: `redirect()` dan `notFound()` bekerja dengan
 * melempar. Bila pemanggilan API dibungkus `try/catch` dan pengalihan dilakukan
 * di dalamnya, lemparan Next ikut tertangkap dan pengalihannya batal — gejalanya
 * halaman tampak "tidak melakukan apa-apa". Dengan mengubah galat menjadi
 * nilai, seluruh keputusan pengalihan bisa berada di luar blok `try`.
 */
export type ApiResult<T> =
  | { ok: true; value: T }
  | { ok: false; unauthorized: boolean; status: number | null; message: string };

export async function loadApi<T>(load: () => Promise<T>): Promise<ApiResult<T>> {
  try {
    return { ok: true, value: await load() };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        ok: false,
        unauthorized: error.isUnauthorized,
        status: error.status,
        // Pesan backend apa adanya — termasuk 403 kepemilikan, yang justru
        // merupakan bukti aturannya ditegakkan server.
        message: error.detail,
      };
    }

    return {
      ok: false,
      unauthorized: false,
      status: null,
      message: error instanceof Error ? error.message : "Gagal memuat data.",
    };
  }
}

/**
 * Jalur perbaikan sekali-coba saat backend menolak access token yang menurut
 * `expired_at` masih berlaku. Server Component tidak boleh menulis cookie,
 * jadi ia menyerahkannya ke route handler lalu kembali ke `returnTo`.
 *
 * Pemanggil wajib menyertakan penanda pada `returnTo` (mis. `?reauth=1`) dan
 * berhenti mencoba bila penanda itu sudah ada — tanpa itu, backend yang terus
 * membalas 401 menghasilkan pengalihan bolak-balik tanpa henti.
 */
export function reauthPath(returnTo: string): string {
  return `/api/auth/refresh?next=${encodeURIComponent(returnTo)}`;
}
