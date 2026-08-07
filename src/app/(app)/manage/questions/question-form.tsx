"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { QuestionKind } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

import { addQuestionVersion, createQuestion } from "./actions";

/**
 * Form soal, dipakai untuk dua hal yang badannya identik: membuat soal baru
 * (`POST /question`) dan menambah versi soal yang ada (`POST /question/version`).
 *
 * Perbedaannya hanya satu argumen, jadi memisahkannya menjadi dua komponen
 * hanya akan menduplikasi seluruh isian beserta pengelolaan opsinya.
 *
 * Komponen ini memegang kunci jawaban (`is_correct`) — itu memang tugasnya di
 * sisi penyusun. Yang dijaga adalah ia tidak pernah dipakai halaman learner:
 * seluruh berkas di bawah `manage/` dan tipe-tipenya di `lib/api/author.ts`.
 */

type OptionDraft = { body: string; is_correct: boolean };

const KIND_LABELS: Record<QuestionKind, string> = {
  single_choice: "Pilihan tunggal",
  multi_choice: "Pilihan ganda",
  essay: "Uraian",
};

const EMPTY_OPTION: OptionDraft = { body: "", is_correct: false };

export function QuestionForm({ questionId }: { questionId?: number }) {
  const router = useRouter();
  const isNewVersion = questionId !== undefined;

  const [stem, setStem] = useState("");
  const [kind, setKind] = useState<QuestionKind>("single_choice");
  const [wordLimit, setWordLimit] = useState("");
  const [options, setOptions] = useState<OptionDraft[]>([{ ...EMPTY_OPTION }, { ...EMPTY_OPTION }]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggleCorrect(index: number, checked: boolean) {
    setOptions((current) =>
      current.map((option, i) => {
        // Pilihan tunggal: menandai satu opsi otomatis melepas yang lain.
        // Ini kenyamanan pengisian, bukan validasi — backend tetap yang menilai
        // apakah kombinasinya sah.
        if (kind === "single_choice") return { ...option, is_correct: i === index && checked };
        return i === index ? { ...option, is_correct: checked } : option;
      }),
    );
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const draft =
      kind === "essay"
        ? { stem, kind, word_limit: wordLimit.trim() === "" ? null : Number(wordLimit) }
        : {
            stem,
            kind,
            options: options
              .filter((option) => option.body.trim() !== "")
              .map((option, index) => ({
                body: option.body,
                is_correct: option.is_correct,
                position: index + 1,
              })),
          };

    startTransition(async () => {
      const response = isNewVersion
        ? await addQuestionVersion(questionId, draft)
        : await createQuestion(draft);

      if (!response.ok) {
        // Pesan backend apa adanya — termasuk penolakan aturan ADR-003.
        setError(response.message);
        return;
      }

      router.replace(ROUTES.manageQuestionDetail(response.created.question_id));
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-md border border-slate-200 bg-white p-4">
      <div className="space-y-1">
        <label htmlFor="stem" className="block text-sm font-medium text-slate-700">
          Pertanyaan
        </label>
        <textarea
          id="stem"
          rows={3}
          required
          value={stem}
          onChange={(event) => setStem(event.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="kind" className="block text-sm font-medium text-slate-700">
          Jenis
        </label>
        <select
          id="kind"
          value={kind}
          onChange={(event) => setKind(event.target.value as QuestionKind)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        >
          {(Object.keys(KIND_LABELS) as QuestionKind[]).map((value) => (
            <option key={value} value={value}>
              {KIND_LABELS[value]}
            </option>
          ))}
        </select>
      </div>

      {kind === "essay" ? (
        <div className="space-y-1">
          <label htmlFor="word_limit" className="block text-sm font-medium text-slate-700">
            Batas kata <span className="text-slate-400">(opsional)</span>
          </label>
          <input
            id="word_limit"
            type="number"
            min={1}
            value={wordLimit}
            onChange={(event) => setWordLimit(event.target.value)}
            className="w-32 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>
      ) : (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">
            Opsi jawaban{" "}
            <span className="text-xs font-normal text-slate-500">
              — centang yang benar; ini kunci jawaban dan tidak pernah dikirim ke learner
            </span>
          </legend>

          {options.map((option, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type={kind === "single_choice" ? "radio" : "checkbox"}
                name="correct"
                checked={option.is_correct}
                onChange={(event) => toggleCorrect(index, event.target.checked)}
                aria-label={`Opsi ${index + 1} benar`}
              />
              <input
                type="text"
                value={option.body}
                placeholder={`Opsi ${index + 1}`}
                onChange={(event) =>
                  setOptions((current) =>
                    current.map((o, i) => (i === index ? { ...o, body: event.target.value } : o)),
                  )
                }
                className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
              {options.length > 2 ? (
                <button
                  type="button"
                  onClick={() => setOptions((current) => current.filter((_, i) => i !== index))}
                  className="text-xs text-slate-500 underline"
                >
                  hapus
                </button>
              ) : null}
            </div>
          ))}

          <button
            type="button"
            onClick={() => setOptions((current) => [...current, { ...EMPTY_OPTION }])}
            className="text-sm text-slate-600 underline"
          >
            + Tambah opsi
          </button>
        </fieldset>
      )}

      {error ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending
          ? "Menyimpan…"
          : isNewVersion
            ? "Simpan sebagai versi baru"
            : "Buat soal"}
      </button>

      <p className="text-xs text-slate-500">
        Soal baru tersimpan sebagai <strong>draft</strong>. Ia harus diterbitkan sebelum dapat
        dipakai di kuis — kuis yang memuat soal draft tidak dapat terbit (ADR-003).
      </p>
    </form>
  );
}
