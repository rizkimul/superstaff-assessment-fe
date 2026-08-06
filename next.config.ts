import type { NextConfig } from "next";

/**
 * Daftar host yang boleh menjadi asal permintaan Server Action.
 *
 * Next membandingkan header `Origin` dengan `Host` sebagai perlindungan CSRF
 * untuk Server Action. Di belakang proxy — Railway, Nginx, dan sejenisnya —
 * keduanya bisa berbeda, dan permintaannya ditolak dengan "Invalid Server
 * Actions request". Gejalanya menyesatkan: halaman biasa tetap normal, hanya
 * pengerjaan kuis (F-03) dan klaim sertifikat (F-04) yang gagal.
 *
 * Diisi lewat environment agar perbaikannya tidak menuntut perubahan kode dan
 * build ulang:
 *
 *   SERVER_ACTIONS_ALLOWED_ORIGINS="nama-app.up.railway.app"
 *
 * Dibiarkan kosong bila tidak dibutuhkan — memperlebar daftar tanpa alasan
 * berarti melonggarkan perlindungan CSRF-nya.
 */
const allowedOrigins = process.env.SERVER_ACTIONS_ALLOWED_ORIGINS?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  // Header respons tidak membocorkan versi framework.
  poweredByHeader: false,

  // Galat tipe tidak boleh lolos ke build produksi; nilai bawaannya memang
  // begini, ditulis eksplisit agar tidak diam-diam dilonggarkan nanti.
  // (Next 16 tidak lagi menjalankan ESLint saat build — lint dijalankan
  // terpisah lewat `npm run lint`.)
  typescript: { ignoreBuildErrors: false },

  ...(allowedOrigins?.length
    ? { experimental: { serverActions: { allowedOrigins } } }
    : {}),
};

export default nextConfig;
