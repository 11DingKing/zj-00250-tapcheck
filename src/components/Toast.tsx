import { useCheckStore, type ToastType } from "@/store/useCheckStore";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

const toastStyles: Record<
  ToastType,
  { bg: string; border: string; text: string; icon: string }
> = {
  success: {
    bg: "bg-emerald-950/95",
    border: "border-emerald-700/60",
    text: "text-emerald-200",
    icon: "text-emerald-400",
  },
  error: {
    bg: "bg-red-950/95",
    border: "border-red-700/60",
    text: "text-red-200",
    icon: "text-red-400",
  },
  warning: {
    bg: "bg-amber-950/95",
    border: "border-amber-700/60",
    text: "text-amber-200",
    icon: "text-amber-400",
  },
  info: {
    bg: "bg-zinc-900/95",
    border: "border-zinc-700/60",
    text: "text-zinc-200",
    icon: "text-zinc-400",
  },
};

function ToastIcon({ type }: { type: ToastType }) {
  const className = `h-5 w-5 ${toastStyles[type].icon}`;
  switch (type) {
    case "success":
      return <CheckCircle2 className={className} />;
    case "error":
      return <AlertCircle className={className} />;
    case "warning":
      return <AlertTriangle className={className} />;
    default:
      return <Info className={className} />;
  }
}

export default function Toast() {
  const toast = useCheckStore((s) => s.toast);
  const hideToast = useCheckStore((s) => s.hideToast);

  if (!toast.visible) return null;

  const style = toastStyles[toast.type];

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div
        className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-lg border ${style.border} ${style.bg} ${style.text} px-4 py-3 shadow-xl backdrop-blur-sm animate-fade-in-up`}
      >
        <div className="mt-0.5 shrink-0">
          <ToastIcon type={toast.type} />
        </div>
        <p className="flex-1 text-sm leading-relaxed">{toast.message}</p>
        <button
          onClick={hideToast}
          className={`shrink-0 rounded p-1 transition-colors hover:bg-white/10 ${style.icon}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
