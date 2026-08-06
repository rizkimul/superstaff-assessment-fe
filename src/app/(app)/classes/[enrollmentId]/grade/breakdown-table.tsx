import type { GradeBreakdownComponent } from "@/lib/api/types";

/**
 * Penampil `breakdown` untuk bentuk komponen penilaian. Bentuk lain ditangani
 * penampil generik di `breakdown-view.tsx`.
 *
 * Diselaraskan 2026-08-07 dengan respons hidup, yang berbeda dari deskripsi
 * kontrak dalam tiga hal: medan skor bernama `score` (bukan `component_score`),
 * nilainya dapat `null`, dan ada medan `computed` yang tidak terdokumentasi.
 *
 * Server Component: kode komponen ini tidak ikut ke bundel klien.
 */

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Angka atau `null` — keduanya sah untuk medan skor. */
function isNullableNumber(value: unknown): value is number | null {
  return value === null || isFiniteNumber(value);
}

/**
 * Dua nama yang mungkin untuk medan yang sama. Yang manapun hadir sudah cukup;
 * yang penting nilainya angka atau `null`, bukan sesuatu yang lain.
 */
function readScoreField(candidate: Record<string, unknown>): unknown {
  return candidate.score !== undefined ? candidate.score : candidate.component_score;
}

/**
 * Yang diwajibkan hanyalah medan yang menjadi kolom tabel. `source_kind`,
 * `content_item_ids`, dan `computed` memperkaya; ketiadaannya tidak membuat
 * tabel jadi salah, jadi tidak layak menjatuhkannya.
 *
 * Perhatikan medan skor **tidak** diwajibkan berupa angka. Pada respons hidup
 * nilainya `null`, dan mewajibkan angka akan menjatuhkan tabel justru pada data
 * yang paling umum.
 */
function isComponent(value: unknown): value is GradeBreakdownComponent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;

  const candidate = value as Record<string, unknown>;
  const score = readScoreField(candidate);

  return (
    typeof candidate.label === "string" &&
    isFiniteNumber(candidate.weight) &&
    isFiniteNumber(candidate.weighted_score) &&
    score !== undefined &&
    isNullableNumber(score)
  );
}

/**
 * Mengembalikan daftar komponen bila `breakdown` cocok, atau `null` bila tidak.
 *
 * Array kosong dianggap tidak cocok: ia ditangani pesan "tidak ada rincian"
 * yang sudah ada, bukan tabel tanpa baris.
 */
export function asBreakdownComponents(breakdown: unknown): GradeBreakdownComponent[] | null {
  if (!Array.isArray(breakdown) || breakdown.length === 0) return null;

  return breakdown.every(isComponent) ? (breakdown as GradeBreakdownComponent[]) : null;
}

/**
 * Tiga keadaan yang berbeda artinya, dan tidak boleh disamakan:
 *
 * - ada isinya  → nilainya, tampilkan
 * - `null`      → backend **menyatakan** tidak ada nilai
 * - tidak ada   → backend tidak menyebutkan apa-apa
 *
 * Menyamakan yang ketiga dengan yang kedua berarti mengarang pernyataan atas
 * nama backend. Dipakai untuk `source_kind` dan untuk medan skor.
 */
type Tristate<T> = { known: true; value: T } | { known: false; declaredNull: boolean };

function sourceKindState(component: GradeBreakdownComponent): Tristate<string> {
  const raw = component.source_kind;

  if (typeof raw === "string" && raw.trim() !== "") return { known: true, value: raw };

  return { known: false, declaredNull: raw === null };
}

function scoreState(component: GradeBreakdownComponent): Tristate<number> {
  const raw = readScoreField(component as unknown as Record<string, unknown>);

  if (isFiniteNumber(raw)) return { known: true, value: raw };

  return { known: false, declaredNull: raw === null };
}

function contentItemIds(component: GradeBreakdownComponent): number[] {
  return Array.isArray(component.content_item_ids) ? component.content_item_ids : [];
}

/** Sel untuk nilai yang tidak diketahui — `null` eksplisit vs medan yang absen. */
function UnknownCell({ declaredNull, nullLabel }: { declaredNull: boolean; nullLabel: string }) {
  return declaredNull ? (
    <span className="text-amber-800">{nullLabel}</span>
  ) : (
    <span className="text-slate-400" title="Tidak disebutkan backend">
      —
    </span>
  );
}

export function BreakdownTable({ components }: { components: GradeBreakdownComponent[] }) {
  const hasUngradable = components.some((component) => {
    const state = sourceKindState(component);
    return !state.known && state.declaredNull;
  });

  const hasNullScore = components.some((component) => {
    const state = scoreState(component);
    return !state.known && state.declaredNull;
  });

  const hasComputedFlag = components.some((component) => component.computed !== undefined);

  return (
    <div className="space-y-3">
      {/* Enam kolom terlalu lebar untuk layar kecil; yang menggulir wadahnya,
          bukan halamannya. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-2xl text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
              <th scope="col" className="py-2 pr-3 font-medium">
                Komponen
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Jenis
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">
                Bobot
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">
                Skor
              </th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">
                Skor terbobot
              </th>
              {/* Nama medan mentah: artinya belum terdokumentasi, jadi tidak
                  diterjemahkan menjadi istilah yang belum tentu benar. */}
              <th scope="col" className="py-2 font-medium">
                <code>computed</code>
              </th>
            </tr>
          </thead>

          <tbody>
            {/* Urutan dari backend dipertahankan. Berbeda dari kurikulum di
                F-02, di sini tidak ada medan `position` — urutan yang dikirim
                adalah satu-satunya sinyal yang ada. */}
            {components.map((component, index) => {
              const ids = contentItemIds(component);
              const sourceKind = sourceKindState(component);
              const score = scoreState(component);

              return (
                <tr
                  key={`${component.label}-${index}`}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className="py-2 pr-3">
                    <span>{component.label}</span>
                    {ids.length > 0 ? (
                      <span className="block text-xs text-slate-400">
                        konten #{ids.join(", #")}
                      </span>
                    ) : null}
                  </td>

                  <td className="py-2 pr-3">
                    {sourceKind.known ? (
                      <span className="text-slate-700">{sourceKind.value}</span>
                    ) : (
                      <UnknownCell
                        declaredNull={sourceKind.declaredNull}
                        nullLabel="tidak dapat dinilai"
                      />
                    )}
                  </td>

                  {/* Angka ditampilkan apa adanya — tidak dibulatkan, tidak
                      diubah satuannya. */}
                  <td className="py-2 pr-3 text-right tabular-nums">{component.weight}</td>

                  <td className="py-2 pr-3 text-right tabular-nums">
                    {score.known ? (
                      score.value
                    ) : (
                      <UnknownCell declaredNull={score.declaredNull} nullLabel="tanpa nilai" />
                    )}
                  </td>

                  <td className="py-2 pr-3 text-right tabular-nums">{component.weighted_score}</td>

                  <td className="py-2">
                    {component.computed === undefined ? (
                      <span className="text-slate-400" title="Tidak disebutkan backend">
                        —
                      </span>
                    ) : (
                      <span className="text-slate-700">{component.computed ? "ya" : "tidak"}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="list-inside list-disc space-y-1 text-xs text-slate-500">
        {/* Pertanyaan yang wajar muncul saat melihat kolom "skor terbobot"
            tanpa total — dijawab di tempat, alih-alih dibiarkan menggantung. */}
        <li>
          Tidak ada baris total di sini dengan sengaja. Angka akhir hanya yang tertera di atas,
          dan itu datang dari backend — menjumlahkan ulang di layar akan menciptakan angka kedua
          yang bisa berbeda.
        </li>

        <li>
          Satuan <span className="font-medium">Bobot</span> tidak dinyatakan kontrak, jadi
          nilainya ditampilkan mentah tanpa tanda persen.
        </li>

        {hasNullScore ? (
          <li>
            &ldquo;Tanpa nilai&rdquo; berarti backend mengirim <code>null</code> untuk skor
            komponen itu; alasannya tidak disertakan.
          </li>
        ) : null}

        {hasUngradable ? (
          <li>
            &ldquo;Tidak dapat dinilai&rdquo; berarti komponen menunjuk konten yang tidak
            memiliki jenis penilaian — backend mengirimnya sebagai{" "}
            <code>source_kind: null</code>.
          </li>
        ) : null}

        {hasComputedFlag ? (
          <li>
            <code>computed</code> dikirim backend tetapi belum tercatat di{" "}
            <code>docs/api-contract.md</code>, jadi ditampilkan apa adanya tanpa tafsir.
          </li>
        ) : null}

        <li>
          Sejak migrasi 0015 tiap komponen merujuk satu content item, sehingga
          <code> content_item_ids</code> praktis selalu berisi satu nomor.
        </li>
      </ul>
    </div>
  );
}
