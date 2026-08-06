import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Header respons tidak membocorkan versi framework.
  poweredByHeader: false,

  // Galat tipe tidak boleh lolos ke build produksi; nilai bawaannya memang
  // begini, ditulis eksplisit agar tidak diam-diam dilonggarkan nanti.
  // (Next 16 tidak lagi menjalankan ESLint saat build — lint dijalankan
  // terpisah lewat `npm run lint`.)
  typescript: { ignoreBuildErrors: false },
};

export default nextConfig;
