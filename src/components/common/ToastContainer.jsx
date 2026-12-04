import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { useToast } from "../../context/toastStore.js";
import { useLanguage } from "../../context/useLanguage.js";

const variantStyles = {
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-900",
    iconColor: "text-emerald-600",
    Icon: CheckCircle2,
  },
  error: {
    container: "border-rose-200 bg-rose-50 text-rose-900",
    iconColor: "text-rose-600",
    Icon: AlertCircle,
  },
  info: {
    container: "border-blue-200 bg-blue-50 text-blue-950",
    iconColor: "text-[#0b2b62]",
    Icon: Info,
  },
};

export default function ToastContainer() {
  const { toasts, dismiss } = useToast();
  const { t } = useLanguage();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-3 top-3 z-[80] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2.5 sm:right-5 sm:top-5"
    >
      {toasts.map((item) => {
        const style = variantStyles[item.type] || variantStyles.info;
        const IconComponent = item.loading ? Loader2 : style.Icon;
        return (
          <div
            key={item.id}
            role={item.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-sm transition-all ${style.container}`}
          >
            <IconComponent
              className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor} ${item.loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <p className="min-w-0 flex-1 font-medium leading-5">
              {item.message}
            </p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label={t("common.dismiss")}
              className="shrink-0 rounded-md p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
