/**
 * ConfirmModal.jsx
 *
 * Reusable confirmation and alert dialog aligned with the CuraAi clinical slate theme.
 */

import { AlertTriangle, X, CheckCircle, Info } from "lucide-react";

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Deletion",
  message = "Are you sure you want to delete this item? This action cannot be undone.",
  confirmText = "Delete",
  cancelText = "Cancel",
  isAlert = false,
  type = "danger",
}) {
  if (!isOpen) return null;

  const typeConfig = {
    danger: {
      icon: <AlertTriangle size={22} />,
      iconBg: "bg-rose-500/10",
      iconColor: "text-rose-400",
      iconBorder: "border-rose-500/25",
      btnClass: "bg-rose-500 hover:bg-rose-400 text-white",
    },
    warning: {
      icon: <AlertTriangle size={22} />,
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-400",
      iconBorder: "border-amber-500/25",
      btnClass: "bg-amber-500 hover:bg-amber-400 text-slate-950",
    },
    success: {
      icon: <CheckCircle size={22} />,
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-400",
      iconBorder: "border-emerald-500/25",
      btnClass: "bg-emerald-500 hover:bg-emerald-400 text-slate-950",
    },
    info: {
      icon: <Info size={22} />,
      iconBg: "bg-teal-500/10",
      iconColor: "text-teal-400",
      iconBorder: "border-teal-500/25",
      btnClass: "btn-primary",
    },
  };

  const currentConfig = typeConfig[type] || typeConfig.danger;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="surface-card bg-[#111827]/95 w-full max-w-sm rounded-2xl p-6 shadow-2xl relative animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/[0.06]"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col items-center text-center">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 border ${currentConfig.iconBg} ${currentConfig.iconColor} ${currentConfig.iconBorder}`}
          >
            {currentConfig.icon}
          </div>
          <h2 className="font-display text-lg font-bold text-white mb-1.5">
            {title}
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            {message}
          </p>

          <div className="flex w-full gap-2.5">
            {!isAlert && (
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 transition-colors font-medium text-sm border border-white/10"
              >
                {cancelText}
              </button>
            )}
            <button
              onClick={() => {
                if (onConfirm) onConfirm();
                else onClose();
              }}
              className={`flex-1 py-2.5 rounded-xl transition-colors font-semibold text-sm ${currentConfig.btnClass}`}
            >
              {isAlert ? "OK" : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
