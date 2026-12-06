import { ChevronLeft, ChevronRight } from "lucide-react";

const base =
  "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border px-3 text-sm font-semibold transition";
const idle =
  "border-slate-300 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0b2b62] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400";

export default function Pagination({ current = 1, last = 1, disabled, onChange, previousLabel, nextLabel }) {
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-label={previousLabel}
        disabled={disabled || current <= 1}
        onClick={() => onChange(current - 1)}
        className={`${base} ${idle}`}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{previousLabel}</span>
      </button>
      <button
        type="button"
        aria-label={nextLabel}
        disabled={disabled || current >= last}
        onClick={() => onChange(current + 1)}
        className={`${base} ${idle}`}
      >
        <span className="hidden sm:inline">{nextLabel}</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
