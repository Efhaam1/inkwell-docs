"use client";

import { useEffect, useRef, useState } from "react";
import { FileCode2, FileDown, FileUp, Loader2, MoreHorizontal } from "lucide-react";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES } from "@/lib/types";
import { api, errorMessage } from "../api";
import { useToast } from "../toast";

export function OverflowMenu({ docId, canEdit, onImport }: { docId: string; canEdit: boolean; onImport: (html: string) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  async function upload(f: File) {
    const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
    if (!IMPORT_ACCEPT.split(",").includes(ext)) return toast.error("Unsupported file. Use .txt, .md, or .docx.");
    if (f.size > IMPORT_MAX_BYTES) return toast.error("That file is over 5 MB.");
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", f);
      const { html } = await api<{ html: string }>(`/api/import?documentId=${docId}`, { method: "POST", body: form });
      onImport(html);
      toast.success(`Inserted contents of ${f.name}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const item = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-sunken";
  return (
    <div ref={ref} className="relative">
      <input ref={file} type="file" hidden accept={IMPORT_ACCEPT} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
      <button className="btn btn-ghost size-9 p-0" aria-label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
      </button>
      {open && (
        <div role="menu" className="rise absolute right-0 z-50 mt-2 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-pop">
          <a role="menuitem" className={item} href={`/api/documents/${docId}/export?format=md`} download onClick={() => setOpen(false)}>
            <FileDown className="size-4 text-muted" aria-hidden />Export as Markdown (.md)
          </a>
          <a role="menuitem" className={item} href={`/api/documents/${docId}/export?format=html`} download onClick={() => setOpen(false)}>
            <FileCode2 className="size-4 text-muted" aria-hidden />Export as HTML (.html)
          </a>
          {canEdit && (
            <>
              <hr className="my-1 border-line" />
              <button role="menuitem" className={item} onClick={() => { setOpen(false); file.current?.click(); }}>
                <FileUp className="size-4 text-muted" aria-hidden />Import from file…
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
