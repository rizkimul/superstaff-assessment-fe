"use server";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import type { QuizAnswer, QuizAttemptStart, QuizSubmitResult } from "@/lib/api/types";
import { remainingMs } from "@/lib/datetime";

/**
 * Server Action terlihat seperti pemanggilan fungsi biasa dari komponen klien,
 * padahal ia **endpoint POST yang terbuka ke jaringan**. Argumennya datang dari
 * browser dan dapat dikarang siapa pun, jadi semuanya divalidasi di sini.
 *
 * Yang tidak pernah menjadi argumen: token. Ia selalu diambil ulang dari cookie
 * `httpOnly` oleh `callApi` — pemanggil tidak dapat memilih bertindak sebagai
 * orang lain.
 */

function positiveInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

export type StartAttemptResult =
  | {
      ok: true;
      attempt: QuizAttemptStart;
      /** Sisa waktu dihitung dengan jam server, bukan jam browser. */
      remainingMs: number | null;
    }
  | { ok: false; message: string };

export async function startAttempt(
  rawEnrollmentId: unknown,
  rawContentItemId: unknown,
): Promise<StartAttemptResult> {
  const enrollmentId = positiveInteger(rawEnrollmentId);
  const contentItemId = positiveInteger(rawContentItemId);

  if (enrollmentId === null || contentItemId === null) {
    return { ok: false, message: "Permintaan tidak sah." };
  }

  const result = await loadApi(() =>
    callApi<QuizAttemptStart>(endpoints.quizAttemptStart(), {
      method: "POST",
      body: { enrollment_id: enrollmentId, content_item_id: contentItemId },
    }),
  );

  // Penolakan backend diteruskan apa adanya: konten terkunci, jatah percobaan
  // habis, atau enrollment bukan milik pemanggil. Semuanya keputusan server.
  if (!result.ok) return { ok: false, message: result.message };

  return {
    ok: true,
    attempt: result.value,
    remainingMs: remainingMs(result.value.expires_at),
  };
}

/**
 * Jawaban disusun ulang dari nol, bukan diteruskan mentah.
 *
 * Badan permintaan yang dikirim ke backend hanya berisi bentuk yang dikenal;
 * properti tambahan dari klien tidak ikut lewat.
 */
function sanitizeAnswers(raw: unknown): QuizAnswer[] | null {
  if (!Array.isArray(raw)) return null;

  const answers: QuizAnswer[] = [];

  for (const item of raw) {
    if (typeof item !== "object" || item === null) return null;

    const candidate = item as Record<string, unknown>;
    const questionVersionId = positiveInteger(candidate.question_version_id);
    if (questionVersionId === null) return null;

    const selectedOptionId = positiveInteger(candidate.selected_option_id);
    if (selectedOptionId !== null) {
      answers.push({
        question_version_id: questionVersionId,
        selected_option_id: selectedOptionId,
      });
      continue;
    }

    if (typeof candidate.essay_text === "string") {
      answers.push({
        question_version_id: questionVersionId,
        essay_text: candidate.essay_text,
      });
      continue;
    }

    return null;
  }

  return answers;
}

export type SubmitAttemptResult =
  | { ok: true; result: QuizSubmitResult }
  | { ok: false; message: string };

export async function submitAttempt(
  rawQuizAttemptId: unknown,
  rawAnswers: unknown,
): Promise<SubmitAttemptResult> {
  const quizAttemptId = positiveInteger(rawQuizAttemptId);
  const answers = sanitizeAnswers(rawAnswers);

  if (quizAttemptId === null || answers === null) {
    return { ok: false, message: "Permintaan tidak sah." };
  }

  const result = await loadApi(() =>
    callApi<QuizSubmitResult>(endpoints.quizAttemptSubmit(), {
      method: "POST",
      body: { quiz_attempt_id: quizAttemptId, answers },
    }),
  );

  // Termasuk penolakan karena lewat waktu. Tidak disembunyikan — justru itu
  // bukti batas waktu ditegakkan server, bukan oleh timer di layar (H5).
  if (!result.ok) return { ok: false, message: result.message };

  return { ok: true, result: result.value };
}
