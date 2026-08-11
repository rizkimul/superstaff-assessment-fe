"use server";

import { revalidatePath } from "next/cache";

import { endpoints } from "@/lib/api/endpoints";
import { loadApi } from "@/lib/api/result";
import { callApi } from "@/lib/api/server";
import { ROUTES } from "@/lib/routes";

/**
 * Operasi tulis skema penilaian.
 *
 * Tidak satu pun action di sini memeriksa bobot. `SUM(weight) <= 100` ditegakkan
 * backend, dan pesannya menyebut angkanya sekaligus sisa kuotanya — *"total bobot
 * akan menjadi 120.00, melebihi 100. Sisa yang tersedia: 70.00."* Memeriksa lebih
 * dulu di sini akan menciptakan sumber kebenaran kedua pada angka yang justru
 * harus dapat disengketakan, dan menukar pesan itu dengan pesan buatan sendiri
 * yang tahu lebih sedikit.
 *
 * Yang divalidasi hanyalah **bentuk** argumen, karena Server Action adalah
 * permukaan HTTP: apa pun bisa dikirim ke sana, bukan hanya form di layar.
 */

function positiveInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function weightValue(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export type GradingResult = { ok: true } | { ok: false; message: string };

const INVALID = "Isian tidak lengkap atau tidak sah.";

function done(programVersionId: number): GradingResult {
  revalidatePath(ROUTES.manageGradingScheme(programVersionId));
  return { ok: true };
}

export async function createGradingScheme(
  rawProgramVersionId: unknown,
  rawPassThreshold: unknown,
): Promise<GradingResult> {
  const programVersionId = positiveInteger(rawProgramVersionId);
  const passThreshold = weightValue(rawPassThreshold);
  if (programVersionId === null || passThreshold === null) return { ok: false, message: INVALID };

  // `rounding` sengaja tidak diekspos: bawaannya `half_up`, dan nilai lain yang
  // diterima backend tidak terdokumentasi di OpenAPI. Menawarkan isian bebas
  // untuk nilai yang tidak diketahui sahnya hanya memindahkan galat ke pengguna.
  const result = await loadApi(() =>
    callApi<unknown>(endpoints.gradingSchemeCreate(), {
      method: "POST",
      body: { program_version_id: programVersionId, pass_threshold: passThreshold },
    }),
  );

  return result.ok ? done(programVersionId) : { ok: false, message: result.message };
}

export async function createGradingComponent(
  rawProgramVersionId: unknown,
  rawSchemeId: unknown,
  rawContentItemId: unknown,
  rawLabel: unknown,
  rawWeight: unknown,
): Promise<GradingResult> {
  const programVersionId = positiveInteger(rawProgramVersionId);
  const gradingSchemeId = positiveInteger(rawSchemeId);
  const contentItemId = positiveInteger(rawContentItemId);
  const label = nonEmptyString(rawLabel);
  const weight = weightValue(rawWeight);

  if (
    programVersionId === null ||
    gradingSchemeId === null ||
    contentItemId === null ||
    label === null ||
    weight === null
  ) {
    return { ok: false, message: INVALID };
  }

  const result = await loadApi(() =>
    callApi<unknown>(endpoints.gradingComponentCreate(), {
      method: "POST",
      body: {
        grading_scheme_id: gradingSchemeId,
        content_item_id: contentItemId,
        label,
        weight,
      },
    }),
  );

  return result.ok ? done(programVersionId) : { ok: false, message: result.message };
}

export async function updateGradingComponent(
  rawProgramVersionId: unknown,
  rawComponentId: unknown,
  rawLabel: unknown,
  rawWeight: unknown,
): Promise<GradingResult> {
  const programVersionId = positiveInteger(rawProgramVersionId);
  const componentId = positiveInteger(rawComponentId);
  const label = nonEmptyString(rawLabel);
  const weight = weightValue(rawWeight);

  if (programVersionId === null || componentId === null || label === null || weight === null) {
    return { ok: false, message: INVALID };
  }

  const result = await loadApi(() =>
    callApi<unknown>(endpoints.gradingComponentUpdate(), {
      method: "PUT",
      body: { component_id: componentId, label, weight },
    }),
  );

  return result.ok ? done(programVersionId) : { ok: false, message: result.message };
}

export async function deleteGradingComponent(
  rawProgramVersionId: unknown,
  rawComponentId: unknown,
): Promise<GradingResult> {
  const programVersionId = positiveInteger(rawProgramVersionId);
  const componentId = positiveInteger(rawComponentId);
  if (programVersionId === null || componentId === null) return { ok: false, message: INVALID };

  const result = await loadApi(() =>
    callApi<unknown>(endpoints.gradingComponentDelete(componentId), { method: "DELETE" }),
  );

  return result.ok ? done(programVersionId) : { ok: false, message: result.message };
}
