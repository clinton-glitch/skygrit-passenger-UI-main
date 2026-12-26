import { useState } from "react";
import { FileText, Upload, X } from "lucide-react";

export interface PickedFile { name: string; size: string }
const size = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

interface FileDropProps { label: string; hint: string; files: PickedFile[]; onChange: (files: PickedFile[]) => void; multiple?: boolean }

/* Only the file's name and size are kept until a backend can store the file. */
export default function FileDrop({ label, hint, files, onChange, multiple }: FileDropProps) {
  const [error, setError] = useState("");
  function add(list: FileList | null) {
    if (!list?.length) return;
    const picked = [...list].slice(0, multiple ? 10 : 1);
    if (picked.some((f) => !/\.(pdf|jpe?g|png)$/i.test(f.name))) return setError("Please choose PDF, JPG or PNG files.");
    if (picked.some((f) => f.size > 10 * 1048576)) return setError("Each file must be 10 MB or smaller.");
    setError("");
    const next = picked.map((f) => ({ name: f.name, size: size(f.size) }));
    onChange(multiple ? [...files, ...next].slice(0, 10) : next);
  }
  return (
    <div>
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:border-brand-600 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-700"
      >
        <input type="file" aria-label={label} accept=".pdf,.jpg,.jpeg,.png" multiple={multiple} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Upload className="h-5 w-5" aria-hidden="true" /></span>
        <span className="text-sm font-semibold text-brand-700">Click to upload or drag &amp; drop</span>
        <span className="text-xs text-slate-500">{hint}</span>
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {files.length > 0 && (
        <ul className="mt-3 space-y-2">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <FileText className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{f.name}</span>
              <span className="text-xs text-slate-500">{f.size}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))} className="focus-ring rounded p-1 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
