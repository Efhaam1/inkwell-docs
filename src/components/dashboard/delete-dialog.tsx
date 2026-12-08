"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { DocSummary } from "@/lib/types";
import { Dialog } from "../dialog";
import { errorMessage } from "../api";

export function DeleteDialog({ doc, onCancel, onConfirm }: { doc: DocSummary; onCancel: () => void; onConfirm: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try { await onConfirm(); } catch (e) { setError(errorMessage(e)); setBusy(false); }
  }

  return (
    <Dialog
      title="Delete this document?"
      description={`“${doc.title}” will be permanently deleted${doc.sharedWithCount ? ` and removed for ${doc.sharedWithCount} collaborator${doc.sharedWithCount > 1 ? "s" : ""}` : ""}. This can't be undone.`}
      onClose={onCancel}
    >
      {error && <p role="alert" className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}
      <div className="flex justify-end gap-2">
        <button className="btn" onClick={onCancel} disabled={busy} autoFocus>Cancel</button>
        <button className="btn btn-danger" onClick={go} disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}Delete
        </button>
      </div>
    </Dialog>
  );
}
