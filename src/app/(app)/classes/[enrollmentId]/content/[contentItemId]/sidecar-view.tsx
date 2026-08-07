import type { ContentKind } from "@/lib/api/types";
import { formatSecondsHuman, formatServerDateTime } from "@/lib/datetime";

/**
 * Penampil isi `sidecar` dari `GET /content_sidecar`.
 *
 * Isinya berbeda untuk tiap `kind`, OpenAPI tidak mendeklarasikan bentuknya
 * sama sekali, dan `live_session` belum pernah teramati. Karena itu komponen ini
 * tidak mengasumsikan susunan apa pun — ia menelusuri apa yang datang, memberi
 * format pada jenis nilai yang dikenali, dan menyerah dengan sopan pada sisanya.
 *
 * Nama kunci ditampilkan **apa adanya** (`due_at`, bukan "Tenggat"), sama
 * seperti `breakdown` di F-04: yang tampil harus dapat dicocokkan langsung
 * dengan respons backend.
 *
 * Server Component: kode komponen ini tidak ikut ke bundel klien.
 */

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function RawJson({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded bg-slate-50 p-3 text-xs text-slate-700">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

/**
 * Format ditentukan dari **akhiran nama medan**, bukan dari tebakan atas
 * nilainya. `due_at` diperlakukan sebagai waktu karena namanya mengatakan
 * begitu; angka 1800 tidak diterka sebagai detik kecuali medannya `*_sec`.
 */
function FieldValue({ name, value }: { name: string; value: unknown }) {
  if (value === null) {
    return (
      <span className="text-amber-800" title="Backend mengirim null">
        tanpa nilai
      </span>
    );
  }

  if (typeof value === "boolean") {
    return <span>{value ? "ya" : "tidak"}</span>;
  }

  if (typeof value === "number" && name.endsWith("_sec")) {
    const human = formatSecondsHuman(value);
    return (
      <span className="tabular-nums">
        {value}
        {human ? <span className="ml-2 text-xs text-slate-400">({human})</span> : null}
      </span>
    );
  }

  if (typeof value === "string" && name.endsWith("_at")) {
    const formatted = formatServerDateTime(value);
    // Bila tidak terbaca sebagai waktu, nilai aslinya tetap ditampilkan —
    // lebih baik mentah daripada hilang.
    return formatted ? <span>{formatted}</span> : <code className="text-xs">{value}</code>;
  }

  if (typeof value === "number") return <span className="tabular-nums">{value}</span>;
  if (typeof value === "string") return <span className="break-words">{value}</span>;

  // Objek atau array — bentuk yang tidak diduga, ditampilkan utuh.
  return <RawJson value={value} />;
}

/** `brief` adalah kalimat, bukan nilai — layak paragraf, bukan baris tabel. */
const PROSE_FIELDS = new Set(["brief", "description", "instructions"]);

export function SidecarView({ kind, sidecar }: { kind: ContentKind; sidecar: unknown }) {
  if (!isPlainObject(sidecar) || Object.keys(sidecar).length === 0) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-slate-600">
          Backend menandai konten ini sudah dikonfigurasi, tetapi isi sidecar-nya kosong atau
          berbentuk lain.
        </p>
        <RawJson value={sidecar} />
      </div>
    );
  }

  const entries = Object.entries(sidecar);
  const prose = entries.filter(([name, value]) => PROSE_FIELDS.has(name) && typeof value === "string");
  const fields = entries.filter(([name]) => !PROSE_FIELDS.has(name));

  return (
    <div className="space-y-4">
      {prose.map(([name, value]) => (
        <div key={name}>
          <p className="text-xs text-slate-500">
            <code>{name}</code>
          </p>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{String(value)}</p>
        </div>
      ))}

      {fields.length > 0 ? (
        <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-sm">
          {fields.map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-slate-500">
                <code className="text-xs">{name}</code>
              </dt>
              <dd>
                <FieldValue name={name} value={value} />
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <p className="text-xs text-slate-500">
        Nama medan ditampilkan apa adanya agar dapat dicocokkan dengan respons backend. Bentuk
        sidecar untuk <code>{kind}</code>
        {kind === "live_session" ? " belum tercatat di docs/api-contract.md" : ""}.
      </p>
    </div>
  );
}
