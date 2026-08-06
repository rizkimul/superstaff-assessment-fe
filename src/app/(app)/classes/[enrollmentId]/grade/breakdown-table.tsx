import type { GradeBreakdownComponent } from "@/lib/api/types";

/**
 * Penampil `breakdown` untuk bentuk yang sudah didokumentasikan: array komponen
 * penilaian. Bentuk lain ditangani penampil generik di `breakdown-view.tsx`.
 *
 * Server Component: kode komponen ini tidak ikut ke bundel klien.
 */

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Kolom tabel — `label`, `weight`, `component_score`, `weighted_score` —
 * diwajibkan; tanpa salah satunya tabel kehilangan kolom dan tidak dapat
 * menjalankan tugasnya.
 *
 * `source_kind` dan `content_item_ids` sengaja tidak diwajibkan. Keduanya
 * memperkaya tampilan, dan menjatuhkan seluruh tabel karena satu medan hiasan
 * yang diganti nama di backend adalah hukuman yang tidak sebanding.
 */
function isComponent(value: unknown): value is GradeBreakdownComponent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.label === "string" &&
    isFiniteNumber(candidate.weight) &&
    isFiniteNumber(candidate.component_score) &&
    isFiniteNumber(candidate.weighted_score)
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

function contentItemIds(component: GradeBreakdownComponent): number[] {
  return Array.isArray(component.content_item_ids) ? component.content_item_ids : [];
}

/**
 * Tiga keadaan yang berbeda artinya, dan tidak boleh disamakan:
 *
 * - ada isinya  → jenis penilaiannya, tampilkan
 * - `null`      → backend **menyatakan** komponen ini tidak dapat dinilai
 * - tidak ada   → backend tidak menyebutkan apa-apa; kita tidak tahu
 *
 * Menyamakan yang ketiga dengan yang kedua berarti mengarang pernyataan atas
 * nama backend.
 */
type SourceKindState = { known: true; value: string } | { known: false; declaredNull: boolean };

function sourceKindState(component: GradeBreakdownComponent): SourceKindState {
  const raw = component.source_kind;

  if (typeof raw === "string" && raw.trim() !== "") return { known: true, value: raw };

  return { known: false, declaredNull: raw === null };
}

export function BreakdownTable({ components }: { components: GradeBreakdownComponent[] }) {
  const hasUngradable = components.some((component) => {
    const state = sourceKindState(component);
    return !state.known && state.declaredNull;
  });

  return (
    <div className="space-y-3">
      {/* Lima kolom terlalu lebar untuk layar kecil; yang menggulir wadahnya,
          bukan halamannya. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-lg text-sm">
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
                Skor komponen
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                Skor terbobot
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
                    ) : sourceKind.declaredNull ? (
                      // `null` adalah informasi, bukan ketiadaan informasi:
                      // backend menyatakan komponen ini tidak dapat dinilai.
                      // Sel kosong akan terbaca seperti data yang hilang.
                      <span className="text-amber-800">tidak dapat dinilai</span>
                    ) : (
                      // Medannya tidak dikirim sama sekali — beda dari `null`,
                      // dan tidak boleh diterjemahkan menjadi pernyataan apa pun.
                      <span className="text-slate-400" title="Tidak disebutkan backend">
                        —
                      </span>
                    )}
                  </td>

                  {/* Angka ditampilkan apa adanya — tidak dibulatkan, tidak
                      diubah satuannya. Kontrak tidak menyatakan `weight`
                      pecahan atau persen, jadi menuliskannya "40%" berarti
                      mengklaim sesuatu yang belum dipastikan. */}
                  <td className="py-2 pr-3 text-right tabular-nums">{component.weight}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {component.component_score}
                  </td>
                  <td className="py-2 text-right tabular-nums">{component.weighted_score}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-1 text-xs text-slate-500">
        {/* Pertanyaan yang wajar muncul saat melihat kolom "skor terbobot"
            tanpa total — dijawab di tempat, alih-alih dibiarkan menggantung. */}
        <p>
          Tidak ada baris total di sini dengan sengaja. Angka akhir hanya yang tertera di atas,
          dan itu datang dari backend — menjumlahkan ulang di layar akan menciptakan angka
          kedua yang bisa berbeda.
        </p>

        {hasUngradable ? (
          <p>
            &ldquo;Tidak dapat dinilai&rdquo; berarti komponen menunjuk konten yang tidak
            memiliki jenis penilaian; backend mengirimkannya sebagai <code>source_kind: null</code>.
          </p>
        ) : null}

        <p>
          Sejak migrasi 0015 tiap komponen merujuk satu content item, sehingga
          <code> content_item_ids</code> praktis selalu berisi satu nomor.
        </p>
      </div>
    </div>
  );
}
