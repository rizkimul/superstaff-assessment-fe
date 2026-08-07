"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { publishQuestionVersion } from "../actions";

/**
 * Tombol terbit.
 *
 * Sengaja tetap dapat ditekan untuk versi yang **sudah** terbit — pola yang
 * sama dengan tombol kirim jawaban di F-03 dan tombol klaim di F-04.
 * Backend membalas `409` beserta pesannya, dan pesan itulah bukti bahwa aturan
 * ADR-003 ditegakkan server, bukan oleh tampilan yang menyembunyikan tombol.
 */
export function PublishButton({
  questionId,
  versionId,
  alreadyPublished,
}: {
  questionId: number;
  versionId: number;
  alreadyPublished: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handlePublish() {
    setError(null);

    startTransition(async () => {
      const response = await publishQuestionVersion(questionId, versionId);

      if (!response.ok) {
        setError(response.message);
        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handlePublish}
        disabled={pending}
        className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:border-slate-500 disabled:opacity-50"
      >
        {pending ? "Menerbitkan…" : alreadyPublished ? "Terbitkan lagi" : "Terbitkan"}
      </button>

      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
