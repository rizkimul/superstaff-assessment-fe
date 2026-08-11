"use server";

import { revalidatePath } from "next/cache";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import { ROUTES } from "@/lib/routes";

/**
 * Memasang kuis ke content item — sambungan terakhir rantai penyusunan.
 *
 * Backend membedakan dua operasi dan mengatakannya sendiri saat salah pilih:
 * `POST` untuk pemasangan pertama, `PUT` untuk menukar versi. Klien **tidak**
 * memeriksa lebih dulu mana yang berlaku; ia mengirim sesuai niat pengguna dan
 * meneruskan penolakan backend apa adanya — termasuk
 * *"Content item already has a quiz attached. Use PUT to swap versions."*,
 * yang menyebut jalur yang benar.
 */

function positiveInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function nonNegativeNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

export type ContentQuizResult = { ok: true } | { ok: false; message: string };

export async function attachQuizToContent(
  rawProgramVersionId: unknown,
  rawContentItemId: unknown,
  rawQuizVersionId: unknown,
  rawTimeLimitSec: unknown,
  rawPassScore: unknown,
  rawMaxAttempts: unknown,
  rawShuffle: unknown,
): Promise<ContentQuizResult> {
  const programVersionId = positiveInteger(rawProgramVersionId);
  const contentItemId = positiveInteger(rawContentItemId);
  const quizVersionId = positiveInteger(rawQuizVersionId);
  const timeLimitSec = positiveInteger(rawTimeLimitSec);
  const passScore = nonNegativeNumber(rawPassScore);
  const maxAttempts = positiveInteger(rawMaxAttempts);

  if (
    programVersionId === null ||
    contentItemId === null ||
    quizVersionId === null ||
    timeLimitSec === null ||
    passScore === null
  ) {
    return { ok: false, message: "Isian pemasangan tidak lengkap atau tidak sah." };
  }

  // Respons suksesnya tidak dipakai — halaman dimuat ulang dari sumbernya.
  // Bentuknya juga belum pernah teramati: pada data demo, konten kuis satu-satunya
  // sudah terpasang, sehingga jalur ini selalu menemui `409`.
  const result = await loadApi(() =>
    callApi<unknown>(endpoints.contentQuizAttach(), {
      method: "POST",
      body: {
        content_item_id: contentItemId,
        quiz_version_id: quizVersionId,
        time_limit_sec: timeLimitSec,
        pass_score: passScore,
        ...(maxAttempts !== null ? { max_attempts: maxAttempts } : {}),
        shuffle_questions: rawShuffle === true,
      },
    }),
  );

  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageProgramDetail(programVersionId));
  return { ok: true };
}

export async function swapContentQuizVersion(
  rawProgramVersionId: unknown,
  rawContentItemId: unknown,
  rawQuizVersionId: unknown,
): Promise<ContentQuizResult> {
  const programVersionId = positiveInteger(rawProgramVersionId);
  const contentItemId = positiveInteger(rawContentItemId);
  const quizVersionId = positiveInteger(rawQuizVersionId);

  if (programVersionId === null || contentItemId === null || quizVersionId === null) {
    return { ok: false, message: "Permintaan tidak sah." };
  }

  // Hanya dua medan: pengaturan lain dipertahankan backend. Mengirim ulang
  // batas waktu di sini justru berisiko menimpanya dengan nilai lama dari layar.
  const result = await loadApi(() =>
    callApi<unknown>(endpoints.contentQuizSwap(), {
      method: "PUT",
      body: { content_item_id: contentItemId, quiz_version_id: quizVersionId },
    }),
  );

  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageProgramDetail(programVersionId));
  return { ok: true };
}
