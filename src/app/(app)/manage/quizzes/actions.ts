"use server";

import { revalidatePath } from "next/cache";

import type {
  QuizCreated,
  QuizItemAdded,
  QuizPublished,
  QuizVersionCreated,
} from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import { ROUTES } from "@/lib/routes";

/**
 * Server Action penyusunan kuis.
 *
 * Tidak satu pun aturan ADR-003 diperiksa di sini. Kuis yang memuat soal draft
 * ditolak backend dengan `422` beserta pesan yang menyebut **berapa** soal dan
 * **apa** yang harus dilakukan — jauh lebih berguna daripada tombol yang mati
 * tanpa penjelasan.
 */

function positiveInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

export type QuizActionResult<T> = { ok: true; value: T } | { ok: false; message: string };

export async function createQuiz(
  rawTitle: unknown,
  rawDescription: unknown,
): Promise<QuizActionResult<QuizCreated>> {
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  if (title === "") return { ok: false, message: "Judul kuis wajib diisi." };

  const description = typeof rawDescription === "string" ? rawDescription.trim() : "";

  const result = await loadApi(() =>
    callApi<QuizCreated>(endpoints.quizCreate(), {
      method: "POST",
      body: description === "" ? { title } : { title, description },
    }),
  );

  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageQuizzes);
  return { ok: true, value: result.value };
}

export async function addQuizVersion(
  rawQuizId: unknown,
): Promise<QuizActionResult<QuizVersionCreated>> {
  const quizId = positiveInteger(rawQuizId);
  if (quizId === null) return { ok: false, message: "Permintaan tidak sah." };

  // Badan permintaan memang kosong; `quiz_id` ada di query, dibangun endpoint.
  const result = await loadApi(() =>
    callApi<QuizVersionCreated>(endpoints.quizVersionCreate(quizId), { method: "POST" }),
  );

  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageQuizDetail(quizId));
  return { ok: true, value: result.value };
}

export async function addQuizItem(
  rawQuizId: unknown,
  rawQuizVersionId: unknown,
  rawQuestionVersionId: unknown,
  rawPosition: unknown,
): Promise<QuizActionResult<QuizItemAdded>> {
  const quizId = positiveInteger(rawQuizId);
  const quizVersionId = positiveInteger(rawQuizVersionId);
  const questionVersionId = positiveInteger(rawQuestionVersionId);
  const position = positiveInteger(rawPosition);

  if (quizId === null || quizVersionId === null || questionVersionId === null || position === null) {
    return { ok: false, message: "Permintaan tidak sah." };
  }

  const result = await loadApi(() =>
    callApi<QuizItemAdded>(endpoints.quizItemAdd(), {
      method: "POST",
      body: {
        quiz_version_id: quizVersionId,
        question_version_id: questionVersionId,
        position,
        weight: 1,
      },
    }),
  );

  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageQuizDetail(quizId));
  return { ok: true, value: result.value };
}

export async function publishQuiz(
  rawQuizId: unknown,
  rawQuizVersionId: unknown,
): Promise<QuizActionResult<QuizPublished>> {
  const quizId = positiveInteger(rawQuizId);
  const quizVersionId = positiveInteger(rawQuizVersionId);
  if (quizId === null || quizVersionId === null) {
    return { ok: false, message: "Permintaan tidak sah." };
  }

  const result = await loadApi(() =>
    callApi<QuizPublished>(endpoints.quizPublish(), {
      method: "POST",
      body: { quiz_version_id: quizVersionId },
    }),
  );

  // Termasuk `422` ADR-003: "N soal di dalam kuis ini versinya belum terbit."
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageQuizDetail(quizId));
  revalidatePath(ROUTES.manageQuizzes);
  return { ok: true, value: result.value };
}
