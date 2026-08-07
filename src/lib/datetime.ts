/**
 * Penanganan timestamp dari backend.
 *
 * Kontrak menuliskan `expires_at` sebagai `"2026-08-06T10:15:00"` — tanpa `Z`
 * dan tanpa offset. Bentuk itu ambigu, dan JavaScript memperlakukannya sebagai
 * **waktu lokal**: `Date.parse("2026-08-06T10:15:00")` menghasilkan nilai yang
 * berbeda tergantung zona waktu mesin yang menjalankannya. Server di WIB akan
 * meleset tujuh jam dari server di UTC untuk masukan yang sama persis.
 *
 * Asumsi yang diambil: timestamp naif dari backend adalah **UTC** — konvensi
 * yang hampir selalu dipakai backend Python/FastAPI.
 *
 * Asumsi itu sengaja dikurung di berkas ini. Bila ternyata backend memaksudkan
 * waktu lokal, koreksinya satu baris di sini, bukan perburuan `new Date()` di
 * seluruh kode. Tercatat sebagai temuan yang belum terverifikasi di
 * `docs/PROGRESS.md`.
 */

const HAS_TIMEZONE = /(?:Z|[+-]\d{2}:?\d{2})$/i;

/** Epoch milidetik, atau `null` bila nilainya tidak terbaca. */
export function parseServerDateTime(raw: string | null | undefined): number | null {
  if (!raw) return null;

  // Bila backend suatu saat mulai mengirim offset, nilai itu yang dipakai —
  // tidak ditimpa asumsi di atas.
  const normalized = HAS_TIMEZONE.test(raw) ? raw : `${raw}Z`;
  const milliseconds = Date.parse(normalized);

  return Number.isNaN(milliseconds) ? null : milliseconds;
}

/**
 * Sisa waktu dihitung di server, lalu dikirim ke klien sebagai **durasi**.
 *
 * Mengirim durasi, bukan waktu absolut, membuat jam browser yang salah setel
 * tidak berpengaruh pada hitung mundur. Klien tinggal menghabiskan durasi itu;
 * ia tidak perlu tahu jam berapa sekarang menurut siapa pun.
 */
export function remainingMs(expiresAt: string, nowMs: number = Date.now()): number | null {
  const expiry = parseServerDateTime(expiresAt);
  if (expiry === null) return null;

  return expiry - nowMs;
}

/**
 * Timestamp untuk ditampilkan, selalu dengan label zona waktunya.
 *
 * Ditulis eksplisit sebagai UTC alih-alih dikonversi ke zona waktu pembaca.
 * Nilai seperti `computed_at` dipakai untuk menelusuri dan menyengketakan nilai,
 * jadi angka yang tampil harus dapat dicocokkan langsung dengan catatan
 * backend — bukan digeser lebih dulu ke zona waktu yang kebetulan aktif.
 */
export function formatServerDateTime(raw: string | null | undefined): string | null {
  const milliseconds = parseServerDateTime(raw);
  if (milliseconds === null) return null;

  return `${new Date(milliseconds).toISOString().slice(0, 19).replace("T", " ")} UTC`;
}

/**
 * Durasi dalam detik menjadi bentuk yang terbaca — `900` → `"15 menit"`.
 *
 * Ini konversi satuan untuk tampilan, bukan penurunan fakta baru: angka
 * aslinya tetap yang ditampilkan sebagai nilai utama, dan bentuk ini hanya
 * petunjuk di sampingnya. Berbeda dari larangan menghitung ulang nilai (F-04),
 * yang menyangkut angka yang wewenangnya ada di server.
 */
export function formatSecondsHuman(totalSeconds: number): string | null {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return null;

  const seconds = Math.floor(totalSeconds);
  const parts: string[] = [];

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;

  if (hours > 0) parts.push(`${hours} jam`);
  if (minutes > 0) parts.push(`${minutes} menit`);
  if (rest > 0) parts.push(`${rest} detik`);

  return parts.length > 0 ? parts.join(" ") : null;
}

/** `mm:ss`, tidak pernah negatif. */
export function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
