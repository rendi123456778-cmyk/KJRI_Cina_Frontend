import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { useLanguage } from "../../context/useLanguage.js";

const variants = {
  success: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-800",
    Icon: CheckCircle2,
    role: "status",
  },
  error: {
    box: "border-rose-200 bg-rose-50 text-rose-700",
    Icon: AlertCircle,
    role: "alert",
  },
  warning: {
    box: "border-amber-200 bg-amber-50 text-amber-800",
    Icon: TriangleAlert,
    role: "status",
  },
  info: {
    box: "border-blue-100 bg-blue-50 text-blue-900",
    Icon: Info,
    role: "status",
  },
};

export default function FeedbackBanner({
  variant = "info",
  message,
  onDismiss,
  className = "",
}) {
  const { t } = useLanguage();
  if (!message) return null;

  const config = variants[variant] || variants.info;
  const Icon = config.Icon;

  return (
    <div
      role={config.role}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${config.box} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-5">{message}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t("common.dismiss")}
          className="shrink-0 rounded p-0.5 opacity-70 transition hover:bg-black/5 hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
