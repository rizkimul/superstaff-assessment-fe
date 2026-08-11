"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import type { AuthorCurriculumContent, GradingComponent } from "@/lib/api/author";

import {
  createGradingComponent,
  createGradingScheme,
  deleteGradingComponent,
  updateGradingComponent,
  type GradingResult,
} from "./actions";

/**
 * Kontrol tulis skema penilaian.
 *
 * Tidak ada satu pun angka yang dijumlahkan di berkas ini. Ringkasan bobot
 * datang dari backend (`total_weight`, `remaining_weight`, `is_valid`), dan
 * penolakan karena melewati 100 juga. Layar ini hanya mengirim dan menampilkan.
 */

function useAction() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<GradingResult>, onDone?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      onDone?.();
      router.refresh();
    });
  }

  const alert = error ? (
    <p role="alert" className="mt-2 rounded bg-red-50 px-3 py-2 text-xs text-red-700">
      {error}
    </p>
  ) : null;

  return { run, pending, alert };
}

export function CreateScheme({ programVersionId }: { programVersionId: number }) {
  const { run, pending, alert } = useAction();
  const [passThreshold, setPassThreshold] = useState("60");

  return (
    <div className="rounded-md border border-slate-200 bg-white px-4 py-4">
      <p className="text-sm text-slate-600">
        Program version ini belum punya skema penilaian. Tanpa skema,{" "}
        <code>grading_components</code> kosong dan <code>/final_grade</code> tidak menghasilkan apa
        pun.
      </p>

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-xs text-slate-600">
          Ambang lulus
          <input
            type="number"
            min={0}
            max={100}
            value={passThreshold}
            onChange={(event) => setPassThreshold(event.target.value)}
            className="mt-1 block w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => createGradingScheme(programVersionId, Number(passThreshold)))}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
        >
          Buat skema
        </button>
      </div>

      {alert}
    </div>
  );
}

/**
 * Pemilih content item mengambil **seluruh** konten kurikulum, termasuk yang
 * tidak dapat dinilai dan yang sudah punya komponen. Keduanya ditandai, tidak
 * disaring: backend menolak dengan pesan yang mengajari — *"Content item
 * bertipe 'lesson' tidak menghasilkan skor…"* dan *"Content item already scored
 * by component 5."* Daftar yang sudah bersih tidak pernah menyampaikan itu.
 *
 * Menandai bukan menghalangi — pola yang sama dengan `[belum terbit]` di F-13
 * tahap C. `<option disabled>` hanya penanda visual; tidak ada pemeriksaan
 * tandingan di action.
 */
export function AddComponent({
  programVersionId,
  gradingSchemeId,
  contents,
  scoredContentItemIds,
}: {
  programVersionId: number;
  gradingSchemeId: number;
  contents: AuthorCurriculumContent[];
  scoredContentItemIds: readonly number[];
}) {
  const { run, pending, alert } = useAction();
  const [contentItemId, setContentItemId] = useState("");
  const [label, setLabel] = useState("");
  const [weight, setWeight] = useState("");

  return (
    <div className="rounded-md border border-slate-200 bg-white px-4 py-4">
      <h2 className="text-sm font-medium">Tambah komponen</h2>

      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-xs text-slate-600">
          Content item
          <select
            value={contentItemId}
            onChange={(event) => setContentItemId(event.target.value)}
            className="mt-1 block w-72 rounded-md border border-slate-300 px-2 py-1 text-sm"
          >
            <option value="">— pilih konten —</option>
            {contents.map((content) => {
              const scored = scoredContentItemIds.includes(content.content_item_id);
              const gradable = content.kind !== "lesson";
              const note = scored ? " [sudah dinilai]" : gradable ? "" : " [tak dapat dinilai]";
              return (
                <option
                  key={content.content_item_id}
                  value={content.content_item_id}
                  disabled={scored || !gradable}
                >
                  #{content.content_item_id} {content.title}
                  {note}
                </option>
              );
            })}
          </select>
        </label>

        <label className="text-xs text-slate-600">
          Label
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className="mt-1 block w-48 rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        </label>

        <label className="text-xs text-slate-600">
          Bobot
          <input
            type="number"
            min={0}
            max={100}
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            className="mt-1 block w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        </label>

        <button
          type="button"
          disabled={pending || contentItemId === "" || label.trim() === "" || weight === ""}
          onClick={() =>
            run(
              () =>
                createGradingComponent(
                  programVersionId,
                  gradingSchemeId,
                  Number(contentItemId),
                  label,
                  Number(weight),
                ),
              () => {
                setContentItemId("");
                setLabel("");
                setWeight("");
              },
            )
          }
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
        >
          Tambah
        </button>
      </div>

      {alert}
    </div>
  );
}

export function ComponentRow({
  programVersionId,
  component,
}: {
  programVersionId: number;
  component: GradingComponent;
}) {
  const { run, pending, alert } = useAction();
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(component.label);
  const [weight, setWeight] = useState(String(component.weight));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {editing ? (
          <>
            <input
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              className="w-48 rounded-md border border-slate-300 px-2 py-1 text-sm"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
              className="w-24 rounded-md border border-slate-300 px-2 py-1 text-sm"
            />
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(
                  () =>
                    updateGradingComponent(
                      programVersionId,
                      component.component_id,
                      label,
                      Number(weight),
                    ),
                  () => setEditing(false),
                )
              }
              className="rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setLabel(component.label);
                setWeight(String(component.weight));
              }}
              className="text-xs text-slate-500 underline"
            >
              batal
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-md border border-slate-300 px-3 py-1 text-xs hover:border-slate-500"
            >
              Ubah
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => deleteGradingComponent(programVersionId, component.component_id))}
              className="rounded-md border border-red-200 px-3 py-1 text-xs text-red-700 hover:border-red-400 disabled:opacity-50"
            >
              Hapus
            </button>
          </>
        )}
      </div>

      {alert}
    </div>
  );
}
