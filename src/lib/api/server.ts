import "server-only";

import { readAccessToken } from "@/lib/auth/session-store";

import { apiRequest, apiRequestPaginated, type ApiRequestOptions } from "./client";
import type { EndpointSpec } from "./endpoints";
import type { Pagination } from "./envelope";

/**
 * Pemanggilan API dari Server Component, Server Action, dan route handler,
 * dengan access token diambil otomatis dari sesi.
 *
 * Token diresolusi di sini, bukan di `client.ts`, agar `client.ts` tetap bebas
 * dari `next/headers` dan tetap dapat dipakai proxy di Edge runtime.
 */
export async function callApi<T>(
  spec: EndpointSpec,
  options: Omit<ApiRequestOptions, "accessToken"> = {},
): Promise<T> {
  const accessToken = spec.auth ? await readAccessToken() : null;

  return apiRequest<T>(spec, {
    ...options,
    accessToken: accessToken ?? undefined,
  });
}

/** Sama seperti `callApi`, tetapi ikut mengembalikan metadata paginasi. */
export async function callApiPaginated<T>(
  spec: EndpointSpec,
  options: Omit<ApiRequestOptions, "accessToken"> = {},
): Promise<{ items: T; pagination: Pagination | null }> {
  const accessToken = spec.auth ? await readAccessToken() : null;

  return apiRequestPaginated<T>(spec, {
    ...options,
    accessToken: accessToken ?? undefined,
  });
}
