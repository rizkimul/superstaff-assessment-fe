import { BreakdownTable, asBreakdownComponents } from "./breakdown-table";

/**
 * Penampil `breakdown` dari `GET /final_grade`.
 *
 * Dua jalur, dicoba berurutan:
 *
 * 1. Bentuk array komponen yang didokumentasikan (F-08) → tabel khusus.
 * 2. Bentuk lain apa pun → penampil generik di bawah, apa adanya.
 *
 * Jalur kedua dipertahankan meski bentuknya kini diketahui, karena bentuk itu
 * berasal dari deskripsi kode backend dan belum pernah dilihat dari respons
 * sungguhan. Perbedaan kecil tidak boleh membuat rincian hilang sama sekali —
 * dan bila jalur kedua yang terpakai, alasannya dinyatakan di layar supaya
 * pergeseran bentuk tidak lewat tanpa disadari.
 *
 * Penampil generik ini tidak mengasumsikan susunan apa pun — ia menelusuri
 * nilai yang datang dan merendernya sebagaimana adanya.
 *
 * Yang **tidak** dilakukan di sini: menghitung, menjumlahkan, membobot, atau
 * mencocokkan `breakdown` dengan `score`. Angka yang tampil adalah angka yang
 * dikirim backend. Perhitungan di klien akan menciptakan sumber kebenaran kedua
 * pada nilai yang justru harus dapat disengketakan.
 *
 * Server Component: kode komponen ini tidak ikut ke bundel klien, sehingga
 * struktur nilai orang lain tidak pernah singgah di berkas JavaScript yang
 * di-cache peramban.
 */

/** Pembatas kedalaman: struktur bersarang dalam dijatuhkan ke JSON mentah. */
const MAX_DEPTH = 4;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScalar(value: unknown): boolean {
  return !isPlainObject(value) && !Array.isArray(value);
}

function formatScalar(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "ya" : "tidak";
  if (typeof value === "string") return value.trim() === "" ? "—" : value;
  if (typeof value === "number") return String(value);

  return String(value);
}

function RawJson({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded bg-slate-50 p-3 text-xs text-slate-700">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function BreakdownNode({ value, depth }: { value: unknown; depth: number }) {
  if (depth >= MAX_DEPTH) return <RawJson value={value} />;

  if (Array.isArray(value)) {
    if (value.length === 0) return <p className="text-sm text-slate-500">(kosong)</p>;

    return (
      <ol className="space-y-2">
        {value.map((item, index) => (
          <li key={index} className="border-l-2 border-slate-200 pl-3">
            <p className="text-xs text-slate-400">#{index + 1}</p>
            <BreakdownNode value={item} depth={depth + 1} />
          </li>
        ))}
      </ol>
    );
  }

  if (isPlainObject(value)) {
    const entries = Object.entries(value);
    if (entries.length === 0) return <p className="text-sm text-slate-500">(kosong)</p>;

    return (
      <ul className="space-y-2">
        {entries.map(([key, child]) => (
          <li key={key}>
            {isScalar(child) ? (
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-1">
                {/* Kunci ditampilkan apa adanya, bukan diterjemahkan. Nilai yang
                    harus dapat disengketakan perlu dapat dilacak balik ke
                    respons backend kata per kata. */}
                <code className="text-xs text-slate-600">{key}</code>
                <span className="text-sm font-medium tabular-nums">{formatScalar(child)}</span>
              </div>
            ) : (
              <div>
                <code className="text-xs text-slate-600">{key}</code>
                <div className="mt-1 border-l-2 border-slate-200 pl-3">
                  <BreakdownNode value={child} depth={depth + 1} />
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return <span className="text-sm">{formatScalar(value)}</span>;
}

export function BreakdownView({ breakdown }: { breakdown: unknown }) {
  const empty =
    breakdown === null ||
    breakdown === undefined ||
    (isPlainObject(breakdown) && Object.keys(breakdown).length === 0) ||
    (Array.isArray(breakdown) && breakdown.length === 0);

  const components = asBreakdownComponents(breakdown);

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4">
      <h2 className="font-medium">Rincian per komponen</h2>

      {empty ? (
        <p className="mt-3 text-sm text-slate-600">
          Backend tidak mengirim rincian untuk nilai ini.
        </p>
      ) : components ? (
        <div className="mt-3">
          <BreakdownTable components={components} />
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Bentuk rincian berbeda dari yang tercatat di <code>docs/api-contract.md</code>,
            jadi ditampilkan apa adanya. Tidak ada data yang hilang — hanya tabel per
            komponennya yang tidak dapat disusun.
          </p>
          <BreakdownNode value={breakdown} depth={0} />
        </div>
      )}

      {/* Jaring pengaman: bila penampil di atas melewatkan sesuatu karena bentuk
          `breakdown` ternyata berbeda dari dugaan, isinya tetap terlihat utuh
          di sini. Tidak ada bagian respons yang disembunyikan dari pembaca. */}
      <details className="mt-4">
        <summary className="cursor-pointer text-xs text-slate-500">
          Lihat JSON mentah dari backend
        </summary>
        <div className="mt-2">
          <RawJson value={breakdown} />
        </div>
      </details>
    </section>
  );
}
