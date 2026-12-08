import { AlertCircle, Check, Loader2 } from "lucide-react";
import type { SaveStatus } from "@/hooks/use-document-saver";

export function SaveIndicator({ status, error }: { status: SaveStatus; error: string | null }) {
  let content: React.ReactNode;
  switch (status) {
    case "saving": content = <><Loader2 className="size-3.5 animate-spin" aria-hidden />Saving…</>; break;
    case "dirty": content = <>Unsaved changes</>; break;
    case "error": content = <span className="text-danger inline-flex items-center gap-1.5" title={error ?? undefined}><AlertCircle className="size-3.5" aria-hidden />Not saved · retrying</span>; break;
    case "conflict": content = <span className="text-warn inline-flex items-center gap-1.5"><AlertCircle className="size-3.5" aria-hidden />Not saved</span>; break;
    default: content = <><Check className="size-3.5 text-ok" aria-hidden />Saved</>;
  }
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted">
      {content}
    </span>
  );
}
