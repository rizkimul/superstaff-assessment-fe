"use server";

import { revalidatePath } from "next/cache";

import type { QuestionDraft, QuestionVersionCreated } from "@/lib/api/author";
import { endpoints } from "@/lib/api/endpoints";
import { loadApi } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import type { QuestionKind } from "@/lib/api/types";
import { ROUTES } from "@/lib/routes";

/**
 * Server Action untuk bank soal.
 *
 * Sama seperti F-03 dan F-04: ini endpoint POST yang terbuka ke jaringan, jadi
 * argumennya divalidasi dan **disusun ulang dari nol** — properti tambahan dari
 * klien tidak ikut lewat ke backend. Token tidak pernah menjadi argumen.
 *
 * Tidak ada satu pun aturan ADR-003 yang diperiksa di sini. Versi terbit yang
 * dicoba diterbitkan lagi ditolak backend dengan `409`, dan pesannya diteruskan
 * apa adanya — itu buktinya aturan ditegakkan server.
 */

const KINDS: readonly QuestionKind[] = ["single_choice", "multi_choice", "essay"];

function positiveInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

/**
 * Menyusun ulang draf soal dari masukan mentah.
 *
 * Untuk `essay`, `options` diabaikan sepenuhnya walau klien mengirimnya —
 * mengirim opsi pada soal uraian tidak punya arti, dan meneruskannya hanya
 * memberi backend sesuatu untuk ditolak.
 */
function sanitizeDraft(raw: unknown): QuestionDraft | null {
  if (typeof raw !== "object" || raw === null) return null;

  const candidate = raw as Record<string, unknown>;

  const stem = typeof candidate.stem === "string" ? candidate.stem.trim() : "";
  if (stem === "") return null;

  const kind = candidate.kind;
  if (typeof kind !== "string" || !KINDS.includes(kind as QuestionKind)) return null;

  if (kind === "essay") {
    const wordLimit = positiveInteger(candidate.word_limit);
    return { stem, kind, word_limit: wordLimit };
  }

  if (!Array.isArray(candidate.options) || candidate.options.length === 0) return null;

  const options: NonNullable<QuestionDraft["options"]> = [];
  for (const item of candidate.options) {
    if (typeof item !== "object" || item === null) return null;

    const option = item as Record<string, unknown>;
    const body = typeof option.body === "string" ? option.body.trim() : "";
    const position = positiveInteger(option.position);
    if (body === "" || position === null) return null;

    options.push({ body, is_correct: option.is_correct === true, position });
  }

  return { stem, kind: kind as QuestionKind, options };
}

export type QuestionWriteResult =
  | { ok: true; created: QuestionVersionCreated }
  | { ok: false; message: string };

export async function createQuestion(rawDraft: unknown): Promise<QuestionWriteResult> {
  const draft = sanitizeDraft(rawDraft);
  if (!draft) return { ok: false, message: "Isian soal tidak lengkap atau tidak sah." };

  const result = await loadApi(() =>
    callApi<QuestionVersionCreated>(endpoints.questionCreate(), {
      method: "POST",
      body: draft,
    }),
  );

  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageQuestions);
  return { ok: true, created: result.value };
}

export async function addQuestionVersion(
  rawQuestionId: unknown,
  rawDraft: unknown,
): Promise<QuestionWriteResult> {
  const questionId = positiveInteger(rawQuestionId);
  const draft = sanitizeDraft(rawDraft);
  if (questionId === null || !draft) {
    return { ok: false, message: "Isian soal tidak lengkap atau tidak sah." };
  }

  const result = await loadApi(() =>
    callApi<QuestionVersionCreated>(endpoints.questionVersionCreate(), {
      method: "POST",
      body: { question_id: questionId, ...draft },
    }),
  );

  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageQuestionDetail(questionId));
  revalidatePath(ROUTES.manageQuestions);
  return { ok: true, created: result.value };
}

export type PublishResult =
  | { ok: true; publishedAt: string | null }
  | { ok: false; message: string };

export async function publishQuestionVersion(
  rawQuestionId: unknown,
  rawVersionId: unknown,
): Promise<PublishResult> {
  const questionId = positiveInteger(rawQuestionId);
  const versionId = positiveInteger(rawVersionId);
  if (questionId === null || versionId === null) {
    return { ok: false, message: "Permintaan tidak sah." };
  }

  const result = await loadApi(() =>
    callApi<{ published_at: string | null }>(endpoints.questionPublish(), {
      method: "POST",
      body: { question_version_id: versionId },
    }),
  );

  // Termasuk `409` ADR-003: "versi soal sudah terbit dan tidak dapat disunting."
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath(ROUTES.manageQuestionDetail(questionId));
  revalidatePath(ROUTES.manageQuestions);
  return { ok: true, publishedAt: result.value.published_at };
}
