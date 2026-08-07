"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { QuestionSummary } from "@/lib/api/author";

import { addQuizItem, addQuizVersion, publishQuiz } from "../actions";

/**
 * Kendali untuk satu versi kuis: menambah soal dan menerbitkan.
 *
 * Daftar soal yang dapat ditambahkan memuat **semuanya**, termasuk yang belum
 * punya versi terbit — bukan hanya yang siap. Alasannya sama dengan tombol
 * kirim di F-03 dan tombol klaim di F-04: menyaringnya di klien akan
 * menyembunyikan aturan ADR-003 alih-alih memperlihatkannya. Menambahkan soal
 * draft lalu menekan Terbitkan menghasilkan pesan backend yang menyebut berapa
 * soal yang bermasalah dan apa yang harus dilakukan.
 *
 * Soal tanpa versi terbit tetap ditandai di daftarnya, supaya penyusun tahu apa
 * yang sedang ia pilih — memberi tahu berbeda dari menghalangi.
 */
export function VersionControls({
  quizId,
  quizVersionId,
  nextPosition,
  isPublished,
  questions,
}: {
  quizId: number;
  quizVersionId: number;
  nextPosition: number;
  isPublished: boolean;
  questions: QuestionSummary[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const response = await action();
      if (!response.ok) {
        // Pesan backend apa adanya.
        setError(response.message ?? "Gagal.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
      {!isPublished ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs text-slate-500">
            Tambah soal
            <select
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
              className="mt-1 block w-full min-w-xs rounded-md border border-slate-300 px-2 py-1 text-sm"
            >
              <option value="">— pilih soal —</option>
              {questions.map((question) => (
                <option
                  key={question.question_id}
                  value={question.latest_published_version_id ?? ""}
                  disabled={question.latest_published_version_id === null}
                >
                  {question.latest_published_version_id === null
                    ? `[belum terbit] ${question.stem}`
                    : `v${question.latest_published_version_no} — ${question.stem}`}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={pending || selected === ""}
            onClick={() =>
              run(() => addQuizItem(quizId, quizVersionId, Number(selected), nextPosition))
            }
            className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:border-slate-500 disabled:opacity-50"
          >
            Tambahkan
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {/* Tetap aktif meski versinya sudah terbit — penolakan backend adalah
            buktinya aturan ditegakkan server. */}
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => publishQuiz(quizId, quizVersionId))}
          className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:border-slate-500 disabled:opacity-50"
        >
          {pending ? "Memproses…" : isPublished ? "Terbitkan lagi" : "Terbitkan versi ini"}
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => addQuizVersion(quizId))}
          className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:border-slate-500 disabled:opacity-50"
        >
          Buat versi baru
        </button>
      </div>

      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
