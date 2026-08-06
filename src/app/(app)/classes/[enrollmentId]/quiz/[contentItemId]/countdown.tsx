"use client";

import { useEffect, useRef, useState } from "react";

import { formatDuration } from "@/lib/datetime";

/**
 * Hitung mundur pengerjaan kuis.
 *
 * Yang diterima komponen ini adalah **durasi** yang sudah dihitung server dari
 * `expires_at`, bukan waktu absolut. Konsekuensinya, jam browser yang salah
 * setel tidak berpengaruh sama sekali — tidak ada perbandingan dengan
 * `Date.now()` di mana pun.
 *
 * Sisa waktu dihitung ulang tiap detik dari `performance.now()`, yang
 * monotonik: nilainya tidak melompat saat jam sistem diubah atau saat
 * penyesuaian NTP. Karena tiap tik menghitung ulang dari selisih awal — bukan
 * mengurangi satu detik dari nilai sebelumnya — tab yang di-throttle di latar
 * belakang otomatis mengoreksi diri begitu aktif lagi.
 *
 * Dan yang paling penting: angka ini **tidak menentukan apa pun**. Batas waktu
 * ditegakkan backend saat pengumpulan (H5). Timer di sini hanya kenyamanan.
 */
export function Countdown({
  initialRemainingMs,
  onExpired,
}: {
  initialRemainingMs: number;
  onExpired: () => void;
}) {
  const [remaining, setRemaining] = useState(initialRemainingMs);

  // Ref, bukan state: dipakai di dalam interval tanpa perlu memicu render ulang
  // atau menyusun ulang efeknya.
  const hasReportedExpiry = useRef(false);
  const onExpiredRef = useRef(onExpired);

  // Callback terbaru disimpan lewat efek, bukan ditulis saat render. Menulis ke
  // ref saat render melanggar aturan React: render harus bebas efek samping,
  // dan hasilnya bisa tidak konsisten saat React membatalkan lalu mengulang
  // render — misalnya di Strict Mode atau saat rendering terputus.
  useEffect(() => {
    onExpiredRef.current = onExpired;
  }, [onExpired]);

  useEffect(() => {
    const startedAt = performance.now();

    const tick = () => {
      const left = initialRemainingMs - (performance.now() - startedAt);
      setRemaining(left);

      if (left <= 0 && !hasReportedExpiry.current) {
        hasReportedExpiry.current = true;
        onExpiredRef.current();
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [initialRemainingMs]);

  const expired = remaining <= 0;

  return (
    <div
      className={`rounded-md px-3 py-2 text-sm ${
        expired ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"
      }`}
    >
      <span className="font-medium tabular-nums">{formatDuration(remaining)}</span>{" "}
      {expired ? "— waktu habis" : "tersisa"}
    </div>
  );
}
