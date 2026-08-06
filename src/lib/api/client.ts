import type { EndpointSpec } from "./endpoints";
import { readPagination, unwrapEnvelope, type Pagination } from "./envelope";
import { ApiError, ApiTransportError, extractDetail } from "./errors";

/**
 * Klien HTTP ke backend. Berkas ini sengaja tidak menyentuh `next/headers`
 * maupun cookie, sehingga aman dipakai dari proxy (Edge runtime) yang tidak
 * punya akses ke API tersebut. Resolusi token dari sesi ada di `server.ts`.
 */

export type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  searchParams?: Record<string, string | number | boolean | undefined>;
  /** Wajib diisi bila `spec.auth` true. */
  accessToken?: string;
  signal?: AbortSignal;
};

/**
 * Baca dan validasi URL backend.
 *
 * Validasinya di sini, bukan dibiarkan `new URL()` gagal saat menyusun alamat,
 * karena kegagalan di sana terbungkus sebagai galat jaringan dan berbunyi
 * "gagal menghubungi backend" — padahal tidak ada yang pernah dihubungi. Pesan
 * yang menunjuk ke tempat yang salah membuang waktu orang yang membacanya.
 *
 * Tidak satu pun pesan di bawah memuat nilai `API_BASE_URL`. Pesan galat
 * berakhir di log dan layar, dan nilai konfigurasi tidak perlu ikut ke sana.
 */
function apiBaseUrl(): string {
  const raw = process.env.API_BASE_URL;

  if (!raw || raw.trim() === "") {
    throw new ApiTransportError(
      "API_BASE_URL belum diatur. Isi di .env.local — tanpa prefiks NEXT_PUBLIC_, " +
        "karena URL backend hanya dipakai di sisi server.",
    );
  }

  const base = raw.trim().replace(/\/+$/, "");

  let parsed: URL;
  try {
    parsed = new URL(base);
  } catch {
    throw new ApiTransportError(
      "API_BASE_URL bukan URL yang sah — kemungkinan besar skemanya tidak ikut tersalin. " +
        "Nilainya harus lengkap seperti https://backend.contoh.app, bukan sekadar nama host.",
    );
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ApiTransportError(
      "API_BASE_URL memakai skema yang tidak didukung. Gunakan https:// (atau http:// untuk lokal).",
    );
  }

  return base;
}

function buildUrl(spec: EndpointSpec, searchParams: ApiRequestOptions["searchParams"]): string {
  const url = new URL(`${apiBaseUrl()}${spec.path}`);

  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  return url.toString();
}

/** Respons kosong (204) bukan galat, tapi juga bukan JSON. */
async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;

  const text = await response.text();
  if (text.trim() === "") return null;

  try {
    return JSON.parse(text);
  } catch {
    // Backend membalas non-JSON — biasanya halaman galat gateway. Potong agar
    // HTML sepanjang satu halaman tidak ikut masuk ke pesan galat.
    return text.slice(0, 300);
  }
}

/**
 * Inti pemanggilan HTTP: mengembalikan badan respons mentah, sebelum amplop
 * diputuskan dibuka atau tidak. Dipisah karena `apiRequest` membuang amplop
 * setelah mengambil `data`, sementara pemanggil yang butuh metadata paginasi
 * harus melihat amplopnya utuh.
 */
async function performRequest(
  spec: EndpointSpec,
  options: ApiRequestOptions = {},
): Promise<unknown> {
  const { method = "GET", body, searchParams, accessToken, signal } = options;

  if (spec.auth && !accessToken) {
    throw new ApiTransportError(`Endpoint ${spec.path} butuh autentikasi, tetapi token tidak ada.`);
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  // Di luar blok `try` di bawah dengan sengaja: salah konfigurasi tidak boleh
  // menyamar sebagai galat jaringan.
  const url = buildUrl(spec, searchParams);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      // Respons milik satu pengguna tidak boleh masuk cache bersama. Next
      // dapat meng-cache fetch di server, dan itu berarti data seseorang
      // bisa tersaji ke orang lain.
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiTransportError(`Gagal menghubungi backend pada ${spec.path}.`, { cause });
  }

  const payload = await readBody(response);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      extractDetail(payload, `Permintaan gagal dengan status ${response.status}.`),
    );
  }

  return payload;
}

export async function apiRequest<T>(
  spec: EndpointSpec,
  options: ApiRequestOptions = {},
): Promise<T> {
  const payload = await performRequest(spec, options);

  // Di sinilah penanda per endpoint dipakai — bukan pemeriksaan bentuk isi.
  return spec.envelope ? unwrapEnvelope<T>(payload, spec.path) : (payload as T);
}

/**
 * Untuk endpoint beramplop yang membawa metadata paginasi di samping `data`.
 *
 * Endpoint tanpa amplop ditolak di sini alih-alih dibiarkan mengembalikan
 * paginasi `null` diam-diam: kalau sampai terpanggil untuk endpoint yang salah,
 * itu keliru pada sisi pemanggil dan harus terlihat.
 */
export async function apiRequestPaginated<T>(
  spec: EndpointSpec,
  options: ApiRequestOptions = {},
): Promise<{ items: T; pagination: Pagination | null }> {
  if (!spec.envelope) {
    throw new ApiTransportError(
      `Endpoint ${spec.path} ditandai tanpa amplop, sehingga tidak membawa metadata paginasi.`,
    );
  }

  const payload = await performRequest(spec, options);

  return {
    items: unwrapEnvelope<T>(payload, spec.path),
    pagination: readPagination(payload),
  };
}
