"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { ROUTES } from "@/lib/routes";

import { createQuiz } from "../actions";

export function QuizForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const response = await createQuiz(title, description);
      if (!response.ok) {
        setError(response.message);
        return;
      }
      router.replace(ROUTES.manageQuizDetail(response.value.quiz_id));
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-md border border-slate-200 bg-white p-4"
    >
      <div className="space-y-1">
        <label htmlFor="title" className="block text-sm font-medium text-slate-700">
          Judul
        </label>
        <input
          id="title"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="description" className="block text-sm font-medium text-slate-700">
          Deskripsi <span className="text-slate-400">(opsional)</span>
        </label>
        <textarea
          id="description"
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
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
        disabled={pending}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Menyimpan…" : "Buat kuis"}
      </button>

      <p className="text-xs text-slate-500">
        Membuat kuis sekaligus membuat versi pertamanya sebagai draft. Soal ditambahkan pada
        halaman detailnya.
      </p>
    </form>
  );
}
