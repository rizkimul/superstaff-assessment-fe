/**
 * Galat backend memakai satu bentuk seragam (T-11) dengan `detail` berisi pesan.
 * Pesan itu diteruskan apa adanya ke layar — penolakan backend adalah bukti
 * aturan ditegakkan server, jadi menyembunyikannya justru menghilangkan buktinya.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

/** Galat jaringan atau bentuk respons yang tidak sesuai kontrak. */
export class ApiTransportError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ApiTransportError";
  }
}

/**
 * FastAPI mengisi `detail` dengan string untuk galat biasa, tetapi dengan array
 * objek untuk galat validasi. Keduanya ditangani agar pesan tetap terbaca
 * manusia alih-alih tampil sebagai "[object Object]".
 */
export function extractDetail(body: unknown, fallback: string): string {
  if (typeof body === "string" && body.trim() !== "") return body;

  if (typeof body === "object" && body !== null) {
    const detail = (body as { detail?: unknown }).detail;

    if (typeof detail === "string" && detail.trim() !== "") return detail;

    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) =>
          typeof item === "object" && item !== null
            ? String((item as { msg?: unknown }).msg ?? "")
            : String(item),
        )
        .filter((message) => message !== "");
      if (messages.length > 0) return messages.join("; ");
    }

    // Amplop skema lama membawa pesan di `message`, bukan `detail`.
    const message = (body as { message?: unknown }).message;
    if (typeof message === "string" && message.trim() !== "") return message;
  }

  return fallback;
}
