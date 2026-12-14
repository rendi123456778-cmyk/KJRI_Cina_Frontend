import { useState } from "react";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  Loader2,
  Table,
} from "lucide-react";

const options = [
  ["excel", "Excel (.xls)", FileSpreadsheet],
  ["csv", "CSV (.csv)", Table],
];

export default function ExportMenu({ busy, label, busyLabel, onSelect }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onBlur={(event) =>
        !event.currentTarget.contains(event.relatedTarget) && setOpen(false)
      }
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
    >
      <button
        type="button"
        disabled={busy}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        {busy ? busyLabel : label}
        <ChevronDown
          className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg sm:left-auto sm:right-0">
          {options.map(([format, text, Icon]) => (
            <button
              key={format}
              type="button"
              onClick={(event) => {
                setOpen(false);
                onSelect(format);
              }}
              onMouseDown={(event) => event.preventDefault()}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0b2b62]"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
