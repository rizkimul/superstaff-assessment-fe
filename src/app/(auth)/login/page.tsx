import Link from "next/link";

import { ROUTES } from "@/lib/routes";

import { LoginForm } from "./login-form";

/**
 * `next` dibersihkan di sini, bukan diteruskan mentah: nilainya berasal dari
 * URL dan berakhir di `router.replace()`. Tanpa pemeriksaan, tautan
 * `/login?next=https://situs-jahat` akan melempar pengguna ke luar tepat
 * setelah ia berhasil masuk.
 */
/**
 * `null` bila tidak ada tujuan yang sah — bukan `/classes`. Tanpa `next`,
 * tujuan ditentukan peran (F-12), dan itu baru diketahui setelah login berhasil.
 */
function safeNextPath(raw: string | undefined): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return null;
  }
  return raw;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const { next, reason } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="text-xl font-semibold">Masuk</h1>
      <p className="mt-1 mb-6 text-sm text-slate-600">Prototipe LMS — alur learner.</p>

      {reason === "expired" ? (
        <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Sesi berakhir. Silakan masuk kembali.
        </p>
      ) : null}

      <LoginForm next={safeNextPath(next)} />

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link href={ROUTES.verify} className="underline">
          Verifikasi sertifikat
        </Link>{" "}
        — tanpa perlu masuk
      </p>
    </main>
  );
}
