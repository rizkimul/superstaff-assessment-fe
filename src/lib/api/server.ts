import "server-only";

import { cache } from "react";

import { readAccessToken } from "@/lib/auth/session-store";

import { apiRequest, apiRequestPaginated, type ApiRequestOptions } from "./client";
import { endpoints, type EndpointSpec } from "./endpoints";
import type { Pagination } from "./envelope";
import type { AuthUser } from "./types";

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

/**
 * Identitas dan peran pengguna saat ini, dari `GET /auth/me`.
 *
 * Peran **tidak** disimpan di cookie sesi. Cookie `httpOnly` tetap dapat
 * disunting lewat panel DevTools, jadi nilainya bukan klaim yang layak
 * dipercaya — dan menaruh sesuatu berbentuk otorisasi di sana mengundang orang
 * berikutnya memperlakukannya sebagai otorisasi. Sumber yang benar adalah
 * backend.
 *
 * `cache()` mende-duplikasi pemanggilan dalam satu render: layout dan halaman
 * di dalamnya berbagi satu permintaan, bukan dua. Biayanya tetap satu perjalanan
 * ke backend per halaman terautentikasi — trade-off yang dipilih sadar demi
 * navigasi yang benar.
 *
 * Catatan dari F-08: endpoint ini dapat membalas `401 Session no longer active`
 * meski access token masih sah, bila sesi refresh sudah dicabut. Pemanggil
 * sebaiknya membungkusnya dengan `loadApi()` dan menangani `unauthorized`.
 */
export const currentUser = cache(async (): Promise<AuthUser> => {
  return callApi<AuthUser>(endpoints.me());
});
