"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";

import type { QuizAnswer, QuizAttemptStart, QuizQuestion, QuizSubmitResult } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

import { startAttempt, submitAttempt } from "./actions";
import { Countdown } from "./countdown";

type AnswerDraft = {
  /** Id opsi terpilih. `single_choice` selalu berisi paling banyak satu. */
  selected: number[];
  essay: string;
};

const EMPTY_DRAFT: AnswerDraft = { selected: [], essay: "" };

/**
 * Menyusun badan permintaan dari jawaban yang diisi pengguna.
 *
 * `multi_choice` dikirim sebagai **beberapa entri dengan
 * `question_version_id` yang sama**, satu per opsi terpilih. Kontrak hanya
 * mendefinisikan `selected_option_id` tunggal per entri dan tidak menyediakan
 * bentuk jamak, jadi inilah satu-satunya susunan yang struktur itu izinkan.
 * Bentuk ini BELUM DIVERIFIKASI terhadap backend sungguhan — tercatat di
 * `docs/PROGRESS.md`.
 *
 * Soal yang tidak dijawab tidak dikirim. Klien tidak memutuskan apakah
 * kekosongan itu boleh; backend yang menilai.
 */
function buildAnswers(
  questions: QuizQuestion[],
  drafts: Record<number, AnswerDraft>,
): QuizAnswer[] {
  const answers: QuizAnswer[] = [];

  for (const question of questions) {
    const draft = drafts[question.question_version_id];
    if (!draft) continue;

    if (question.kind === "essay") {
      if (draft.essay.trim() !== "") {
        answers.push({
          question_version_id: question.question_version_id,
          essay_text: draft.essay,
        });
      }
      continue;
    }

    for (const optionId of draft.selected) {
      answers.push({
        question_version_id: question.question_version_id,
        selected_option_id: optionId,
      });
    }
  }

  return answers;
}

export function QuizRunner({
  enrollmentId,
  contentItemId,
}: {
  enrollmentId: number;
  contentItemId: number;
}) {
  const [attempt, setAttempt] = useState<QuizAttemptStart | null>(null);
  const [initialRemainingMs, setInitialRemainingMs] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, AnswerDraft>>({});
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleExpired = useCallback(() => setExpired(true), []);

  function handleStart() {
    setError(null);

    startTransition(async () => {
      const response = await startAttempt(enrollmentId, contentItemId);

      if (!response.ok) {
        setError(response.message);
        return;
      }

      setAttempt(response.attempt);
      setInitialRemainingMs(response.remainingMs);
      setExpired(response.remainingMs !== null && response.remainingMs <= 0);
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!attempt) return;

    setError(null);

    startTransition(async () => {
      const response = await submitAttempt(
        attempt.quiz_attempt_id,
        buildAnswers(attempt.questions, drafts),
      );

      if (!response.ok) {
        // Termasuk penolakan karena lewat waktu — ditampilkan apa adanya.
        setError(response.message);
        return;
      }

      setResult(response.result);
    });
  }

  function setSelection(question: QuizQuestion, optionId: number, checked: boolean) {
    setDrafts((current) => {
      const draft = current[question.question_version_id] ?? EMPTY_DRAFT;

      const selected =
        question.kind === "single_choice"
          ? [optionId]
          : checked
            ? [...draft.selected, optionId]
            : draft.selected.filter((id) => id !== optionId);

      return { ...current, [question.question_version_id]: { ...draft, selected } };
    });
  }

  function setEssay(question: QuizQuestion, essay: string) {
    setDrafts((current) => ({
      ...current,
      [question.question_version_id]: {
        ...(current[question.question_version_id] ?? EMPTY_DRAFT),
        essay,
      },
    }));
  }

  if (result) {
    return <QuizResult result={result} enrollmentId={enrollmentId} />;
  }

  if (!attempt) {
    return (
      <div className="space-y-4">
        <div className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
          <p>
            Menekan tombol di bawah akan memulai percobaan baru. Jumlah percobaan dibatasi
            backend, jadi percobaan hanya dibuat saat Anda menekan tombol — bukan saat halaman
            ini dibuka atau dimuat ulang.
          </p>
        </div>

        {error ? <ErrorNote message={error} /> : null}

        <button
          type="button"
          onClick={handleStart}
          disabled={pending}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Memulai…" : "Mulai kuis"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Percobaan ke-{attempt.attempt_no} · attempt #{attempt.quiz_attempt_id}
        </p>

        {initialRemainingMs === null ? (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Batas waktu tidak terbaca dari server
          </p>
        ) : (
          <Countdown initialRemainingMs={initialRemainingMs} onExpired={handleExpired} />
        )}
      </div>

      {expired ? (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Waktu di layar sudah habis. Tombol kirim sengaja tetap aktif — yang menentukan
          diterima atau tidaknya jawaban adalah backend, bukan hitung mundur ini.
        </p>
      ) : null}

      <ol className="space-y-4">
        {attempt.questions.map((question, index) => (
          <li
            key={question.question_version_id}
            className="rounded-md border border-slate-200 bg-white p-4"
          >
            <fieldset>
              <legend className="font-medium">
                <span className="text-slate-400">{index + 1}.</span> {question.stem}
              </legend>

              {question.kind === "essay" ? (
                <textarea
                  rows={4}
                  value={drafts[question.question_version_id]?.essay ?? ""}
                  onChange={(event) => setEssay(question, event.target.value)}
                  className="mt-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
              ) : (
                <div className="mt-3 space-y-2">
                  {(question.options ?? []).map((option) => {
                    const draft = drafts[question.question_version_id] ?? EMPTY_DRAFT;
                    const checked = draft.selected.includes(option.id);

                    return (
                      <label
                        key={option.id}
                        className="flex items-start gap-2 text-sm text-slate-700"
                      >
                        <input
                          type={question.kind === "single_choice" ? "radio" : "checkbox"}
                          name={`q-${question.question_version_id}`}
                          checked={checked}
                          onChange={(event) =>
                            setSelection(question, option.id, event.target.checked)
                          }
                          className="mt-0.5"
                        />
                        <span>{option.body}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              <p className="mt-3 text-xs text-slate-400">
                {question.kind === "multi_choice"
                  ? "Boleh memilih lebih dari satu"
                  : question.kind === "single_choice"
                    ? "Pilih satu"
                    : "Jawaban uraian"}
              </p>
            </fieldset>
          </li>
        ))}
      </ol>

      {error ? <ErrorNote message={error} /> : null}

      <button
        type="submit"
        // Sengaja TIDAK dimatikan saat waktu habis. Mematikannya menjadikan
        // klien penegak batas waktu — persis pola H5 yang jadi temuan pada
        // sistem lama. Penolakan harus datang dari backend agar terbukti.
        disabled={pending}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Mengirim…" : "Kirim jawaban"}
      </button>
    </form>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </p>
  );
}

/**
 * Hanya menampilkan angka dari backend. Tidak ada perbandingan jawaban, tidak
 * ada perhitungan skor, tidak ada penanda benar/salah — kunci jawaban memang
 * tidak pernah dikirim (C3), dan tidak boleh disimpulkan di sini.
 */
function QuizResult({
  result,
  enrollmentId,
}: {
  result: QuizSubmitResult;
  enrollmentId: number;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-slate-200 bg-white p-4">
        <h2 className="font-medium">Jawaban terkirim</h2>
        <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-slate-500">Status</dt>
          <dd>{result.status}</dd>
          <dt className="text-slate-500">Skor</dt>
          <dd>{result.score}</dd>
          <dt className="text-slate-500">Lulus</dt>
          <dd>{result.passed ? "ya" : "tidak"}</dd>
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          Nilai ini dihitung backend. Rincian per komponen penilaian ditampilkan pada halaman
          nilai akhir (F-04).
        </p>
      </div>

      <Link href={ROUTES.classDetail(enrollmentId)} className="text-sm text-slate-600 underline">
        ← Kembali ke kurikulum
      </Link>
    </div>
  );
}
