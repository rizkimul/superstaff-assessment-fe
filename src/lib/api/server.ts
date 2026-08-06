import "server-only";

import { readAccessToken } from "@/lib/auth/session-store";

import { apiRequest, type ApiRequestOptions } from "./client";
import type { EndpointSpec } from "./endpoints";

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
