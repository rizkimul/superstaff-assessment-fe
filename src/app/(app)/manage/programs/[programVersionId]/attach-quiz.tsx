"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { QuizAttachment, QuizSummary } from "@/lib/api/author";

import { attachQuizToContent, swapContentQuizVersion } from "./actions";

const DEFAULT_TIME_LIMIT_SEC = 1800;
const DEFAULT_PASS_SCORE = 60;
const DEFAULT_MAX_ATTEMPTS = 3;

function initialField(value: number | null, fallback: number): string {
  return String(value ?? fallback);
}

/**
 * Memasang atau menukar kuis pada satu content item.
 *
 * Dua tombol untuk dua operasi backend yang berbeda, dan **klien tidak memilih
 * salah satunya untuk pengguna**: ia tidak memeriksa lebih dulu apakah konten
 * sudah punya kuis. Kalau salah tekan, backend menjawab dengan pesan yang
 * menyebut jalur yang benar — *"Use PUT to swap versions."* Menebaknya di sini
 * berarti menyembunyikan aturan yang justru ingin diperlihatkan.
 *
 * Daftar kuis memuat semuanya, termasuk yang belum punya versi terbit. Yang
 * belum terbit ditandai dan tidak dapat dipilih di `<select>` — penanda, bukan
 * penjagaan: tidak ada pemeriksaan tandingan di action, dan penolakannya tetap
 * datang dari backend. (Kasusnya belum sempat teramati: seluruh kuis di data
 * demo sudah punya versi terbit.)
 *
 * `current` datang dari `/content_sidecar` dan hanya **ditampilkan**. Kedua
 * tombol tetap aktif walau dari situ sudah jelas mana yang berlaku: begitu
 * klien memilihkan operasinya, pesan `409` yang menyebut jalur benar tidak akan
 * pernah terbaca siapa pun. Menandai bukan menghalangi — sama seperti tombol
 * terbit di tahap B dan C.
 */
export function AttachQuiz({
  programVersionId,
  contentItemId,
  quizzes,
  current,
  currentKnown,
}: {
  programVersionId: number;
  contentItemId: number;
  quizzes: QuizSummary[];
  /** `null` berarti terbaca dan belum ada kuis terpasang. */
  current: QuizAttachment | null;
  /** `false` berarti sidecar-nya gagal dibaca — berbeda dari "belum terpasang". */
  currentKnown: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [quizVersionId, setQuizVersionId] = useState("");
  // Pengaturan yang sudah tersimpan menjadi nilai awal, supaya pemasangan ulang
  // tidak diam-diam mengembalikannya ke angka bawaan layar ini.
  const [timeLimit, setTimeLimit] = useState(
    initialField(current?.time_limit_sec ?? null, DEFAULT_TIME_LIMIT_SEC),
  );
  const [passScore, setPassScore] = useState(
    initialField(current?.pass_score ?? null, DEFAULT_PASS_SCORE),
  );
  const [maxAttempts, setMaxAttempts] = useState(
    initialField(current?.max_attempts ?? null, DEFAULT_MAX_ATTEMPTS),
  );
  const [shuffle, setShuffle] = useState(current?.shuffle_questions === true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const response = await action();
      if (!response.ok) {
        setError(response.message ?? "Gagal.");
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  // Versi terpasang dicocokkan ke judul kuis lewat `latest_published_version_id`.
  // Tidak ketemu bukan berarti salah: versi lama tetap terpasang setelah kuisnya
  // menerbitkan versi lebih baru, dan daftar tidak menawarkan versi `archived`.
  const attachedQuiz =
    current?.quiz_version_id != null
      ? quizzes.find((quiz) => quiz.latest_published_version_id === current.quiz_version_id)
      : undefined;

  const summary = !currentKnown ? (
    <span className="text-xs text-slate-400">kuis terpasang tidak terbaca</span>
  ) : current === null ? (
    <span className="text-xs text-slate-500">belum ada kuis terpasang</span>
  ) : (
    <span className="text-xs text-slate-600">
      terpasang: {attachedQuiz ? `${attachedQuiz.title} — ` : ""}
      quiz_version #{current.quiz_version_id ?? "?"}
      {current.quiz_version_id != null && !attachedQuiz ? " (bukan versi terbit terakhir)" : ""}
    </span>
  );

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:border-slate-500"
        >
          Pasang / tukar kuis
        </button>
        {summary}
      </div>
    );
  }

  const selected = Number(quizVersionId);

  return (
    <div className="mt-2 space-y-3 rounded-md bg-slate-50 p-3">
      {summary}

      <label className="block text-xs text-slate-600">
        Versi kuis terbit
        <select
          value={quizVersionId}
          onChange={(event) => setQuizVersionId(event.target.value)}
          className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
        >
          <option value="">— pilih kuis —</option>
          {quizzes.map((quiz) => (
            <option
              key={quiz.quiz_id}
              value={quiz.latest_published_version_id ?? ""}
              disabled={quiz.latest_published_version_id === null}
            >
              {quiz.latest_published_version_id === null
                ? `[belum terbit] ${quiz.title}`
                : `v${quiz.latest_published_version_no} — ${quiz.title}`}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap gap-3 text-xs text-slate-600">
        <label>
          Batas waktu (detik)
          <input
            type="number"
            min={1}
            value={timeLimit}
            onChange={(event) => setTimeLimit(event.target.value)}
            className="mt-1 block w-28 rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
        <label>
          Ambang lulus
          <input
            type="number"
            min={0}
            value={passScore}
            onChange={(event) => setPassScore(event.target.value)}
            className="mt-1 block w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
        <label>
          Maks. percobaan
          <input
            type="number"
            min={1}
            value={maxAttempts}
            onChange={(event) => setMaxAttempts(event.target.value)}
            className="mt-1 block w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
        <label className="flex items-end gap-2 pb-1">
          <input
            type="checkbox"
            checked={shuffle}
            onChange={(event) => setShuffle(event.target.checked)}
          />
          Acak soal
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending || quizVersionId === ""}
          onClick={() =>
            run(() =>
              attachQuizToContent(
                programVersionId,
                contentItemId,
                selected,
                Number(timeLimit),
                Number(passScore),
                Number(maxAttempts),
                shuffle,
              ),
            )
          }
          className="rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
        >
          Pasang (pertama kali)
        </button>

        <button
          type="button"
          disabled={pending || quizVersionId === ""}
          onClick={() => run(() => swapContentQuizVersion(programVersionId, contentItemId, selected))}
          className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:border-slate-500 disabled:opacity-50"
        >
          Tukar versi
        </button>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="px-2 py-1 text-xs text-slate-500 underline"
        >
          batal
        </button>
      </div>

      <p className="text-xs text-slate-500">
        &ldquo;Pasang&rdquo; hanya untuk konten yang belum punya kuis; untuk yang sudah, backend
        meminta &ldquo;Tukar versi&rdquo;. Menukar versi mempertahankan batas waktu dan ambang
        lulus yang sudah tersimpan.
      </p>

      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
