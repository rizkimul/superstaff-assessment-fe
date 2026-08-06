import { apiRequest } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { RefreshData } from "@/lib/api/types";

import type { Session } from "./session";

/**
 * Penukaran refresh token. Tidak menyentuh cookie sama sekali — pemanggilnya
 * yang menyimpan hasilnya, karena cara menulis cookie berbeda antara proxy
 * (lewat objek respons) dan route handler (lewat `cookies()`).
 */
async function requestRefresh(current: Session): Promise<Session> {
  const data = await apiRequest<RefreshData>(endpoints.refreshToken(), {
    method: "POST",
    body: { refresh_token: current.refresh_token },
  });

  return {
    access_token: data.access_token,
    expired_at: data.expired_at,
    // Refresh token dirotasi backend (T-07/H7): nilai yang baru saja dikirim
    // menjadi tidak berlaku. Kontrak belum memastikan apakah penggantinya ikut
    // dalam respons ini, jadi yang lama hanya dibuang bila ada penggantinya —
    // membuangnya tanpa pengganti berarti sesi mati seketika.
    refresh_token: data.refresh_token ?? current.refresh_token,
  };
}

/**
 * Beberapa permintaan yang berjalan bersamaan bisa sama-sama mendapati token
 * kedaluwarsa. Bila semuanya me-refresh, yang pertama merotasi refresh token
 * dan sisanya memakai nilai yang sudah mati — pengguna terlempar ke login
 * tanpa sebab yang terlihat.
 *
 * Peta ini menyatukan permintaan refresh yang memakai refresh token sama
 * menjadi satu panggilan. Cakupannya satu proses: bila aplikasi berjalan di
 * banyak instance serverless, dua instance masih bisa berlomba. Mitigasi
 * sesungguhnya adalah refresh proaktif di proxy, yang membuat kondisi ini
 * jarang tercapai.
 */
const inFlight = new Map<string, Promise<Session>>();

export function refreshSession(current: Session): Promise<Session> {
  const key = current.refresh_token;

  const existing = inFlight.get(key);
  if (existing) return existing;

  const pending = requestRefresh(current).finally(() => {
    inFlight.delete(key);
  });

  inFlight.set(key, pending);
  return pending;
}
