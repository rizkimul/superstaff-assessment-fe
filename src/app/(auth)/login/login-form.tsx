"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Satu-satunya komponen klien di F-01.
 *
 * Kredensial dikirim ke route handler kita sendiri, bukan ke backend. Balasan
 * yang diterima komponen ini tidak memuat token sama sekali — token hanya ada
 * di cookie `httpOnly` yang tidak dapat dibaca JavaScript (H12).
 */
export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }),
      });

      const body = (await response.json()) as { error?: string; redirectTo?: string };

      if (!response.ok) {
        // Pesan penolakan backend ditampilkan apa adanya.
        setError(body.error ?? "Login gagal.");
        return;
      }

      // `next` menang bila ada: pengguna memang sedang menuju suatu tempat
      // sebelum diminta masuk. Tanpa itu, tujuannya mengikuti peran — admin
      // yang mendarat di daftar kelas kosong akan mengira sistemnya rusak.
      router.replace(next ?? body.redirectTo ?? "/classes");
      // Cookie sesi baru saja berubah; tanpa refresh, Server Component masih
      // dirender memakai hasil render sebelumnya yang belum punya sesi.
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="email" className="block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="password" className="block text-sm font-medium text-slate-700">
          Kata sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </div>

      {error ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {submitting ? "Memproses…" : "Masuk"}
      </button>
    </form>
  );
}
