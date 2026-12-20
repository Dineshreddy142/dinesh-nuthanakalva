import { AlertTriangle } from "lucide-react";

export default function ConfirmDialog({ open, title, message, onConfirm, onCancel, loading }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="bento-glass w-full max-w-sm rounded-2xl p-6 text-slate-100">
        <div className="mb-3 flex items-center gap-2.5 text-red-400">
          <AlertTriangle className="h-5 w-5" />
          <h3 className="text-base font-bold">{title || "Confirm Delete"}</h3>
        </div>
        <p className="mb-5 text-sm text-slate-300">{message || "Are you sure? This action cannot be undone."}</p>
        <div className="flex justify-end gap-2.5">
          <button
            onClick={onCancel}
            disabled={loading}
            className="rounded-full border border-violet-500/30 px-4 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
