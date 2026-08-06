import { ApiTransportError } from "./errors";

/**
 * Amplop skema lama. Backend sedang masa transisi (strangler fig), sehingga
 * sebagian endpoint membungkus hasil di sini dan sebagian mengembalikan
 * objeknya langsung. Lihat tabel di `docs/api-contract.md`.
 */
export type Envelope<T> = {
  data: T;
  meta?: Record<string, unknown>;
  success: boolean;
  code: number;
  message: string;
};

export type PaginatedEnvelope<T> = Envelope<T> & {
  page: number;
  size: number;
  pageSize: number;
  totalRow: number;
  totalPage: number;
};

export type Pagination = {
  page: number;
  size: number;
  pageSize: number;
  totalRow: number;
  totalPage: number;
};

/**
 * Buka amplop tanpa menebak: bila `data` tidak ada, itu berarti kontrak
 * bergeser dan harus terlihat sekarang juga. Mengembalikan `undefined`
 * diam-diam hanya memindahkan kegagalan ke tempat yang jauh lebih sulit dilacak.
 */
export function unwrapEnvelope<T>(body: unknown, path: string): T {
  if (typeof body !== "object" || body === null || !("data" in body)) {
    throw new ApiTransportError(
      `Respons ${path} ditandai beramplop, tetapi tidak memuat properti "data". ` +
        `Bila backend memang berubah, catat di docs/PROGRESS.md — jangan diakali di klien.`,
    );
  }

  return (body as Envelope<T>).data;
}

export function readPagination(body: unknown): Pagination | null {
  if (typeof body !== "object" || body === null) return null;

  const candidate = body as Partial<Pagination>;
  if (typeof candidate.totalRow !== "number") return null;

  return {
    page: candidate.page ?? 1,
    size: candidate.size ?? 0,
    pageSize: candidate.pageSize ?? 0,
    totalRow: candidate.totalRow,
    totalPage: candidate.totalPage ?? 1,
  };
}
