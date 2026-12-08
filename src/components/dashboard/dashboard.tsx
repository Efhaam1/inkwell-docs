"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, FileUp, Loader2, UploadCloud } from "lucide-react";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES, type DocDetail, type DocListResponse, type DocSummary, type PublicUser } from "@/lib/types";
import { api, errorMessage } from "../api";
import { Logo } from "../avatar";
import { UserMenu } from "../user-menu";
import { useToast } from "../toast";
import { DocRow } from "./doc-row";
import { DeleteDialog } from "./delete-dialog";
import { DocSection } from "./doc-section";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: DocListResponse };

export function Dashboard({ user }: { user: PublicUser }) {
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<State>({ status: "loading" });
  const [busy, setBusy] = useState<"new" | "import" | null>(null);
  const [toDelete, setToDelete] = useState<DocSummary | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  const fetchList = useCallback(
    () =>
      api<DocListResponse>("/api/documents")
        .then((data): State => ({ status: "ready", data }))
        .catch((e): State => ({ status: "error", message: errorMessage(e) })),
    [],
  );
  const load = useCallback(() => { setState({ status: "loading" }); fetchList().then(setState); }, [fetchList]);

  useEffect(() => { fetchList().then(setState); }, [fetchList]);

  async function createDoc() {
    setBusy("new");
    try {
      const doc = await api<DocDetail>("/api/documents", { method: "POST", json: {} });
      router.push(`/documents/${doc.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy(null);
    }
  }

  const importFile = useCallback(async (file: File) => {
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!IMPORT_ACCEPT.split(",").includes(ext)) return toast.error("Unsupported file. Use .txt, .md, or .docx.");
    if (file.size > IMPORT_MAX_BYTES) return toast.error("That file is over 5 MB.");
    setBusy("import");
    try {
      const form = new FormData();
      form.append("file", file);
      const doc = await api<DocDetail>("/api/import", { method: "POST", body: form });
      toast.success(`Imported “${doc.title}”`);
      router.push(`/documents/${doc.id}`);
    } catch (e) {
      toast.error(errorMessage(e));
      setBusy(null);
    }
  }, [router, toast]);

  // Window-level drag & drop (depth counter avoids flicker from child enter/leave).
  useEffect(() => {
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const enter = (e: DragEvent) => { if (hasFiles(e)) { dragDepth.current++; setDragging(true); } };
    const leave = (e: DragEvent) => { if (hasFiles(e) && --dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); } };
    const over = (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      const f = e.dataTransfer?.files[0];
      if (f) importFile(f);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
  }, [importFile]);

  async function confirmDelete() {
    if (!toDelete) return;
    await api(`/api/documents/${toDelete.id}`, { method: "DELETE" });
    toast.success(`Deleted “${toDelete.title}”`);
    setToDelete(null);
    setState((s) => s.status === "ready" ? { status: "ready", data: { ...s.data, owned: s.data.owned.filter((d) => d.id !== toDelete.id) } } : s);
  }

  const data = state.status === "ready" ? state.data : null;
  const noDocs = data && data.owned.length === 0 && data.shared.length === 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-5">
          <Logo />
          <UserMenu user={user} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-medium tracking-tight">Documents</h1>
            <p className="mt-1 text-[13px] text-muted">Supports .txt, .md, .docx · up to 5 MB. Drop a file anywhere to import it.</p>
          </div>
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept={IMPORT_ACCEPT} hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) importFile(f); }} />
            <button className="btn" disabled={busy !== null} onClick={() => fileRef.current?.click()}>
              {busy === "import" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <FileUp className="size-4" aria-hidden />}
              Import file
            </button>
            <button className="btn btn-primary" disabled={busy !== null} onClick={createDoc}>
              {busy === "new" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <FilePlus2 className="size-4" aria-hidden />}
              New document
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-10" aria-busy={state.status === "loading"}>
          {state.status === "loading" && <LoadingList />}
          {state.status === "error" && (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-5 text-sm">
              <p className="font-medium text-danger">Couldn&apos;t load your documents</p>
              <p className="mt-1 text-muted">{state.message}</p>
              <button className="btn mt-3" onClick={load}>Try again</button>
            </div>
          )}
          {noDocs && (
            <div className="rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center">
              <h2 className="font-serif text-xl font-medium">Nothing here yet</h2>
              <p className="mx-auto mt-1 max-w-sm text-[13px] text-muted">Start a blank document, or import a Word, Markdown, or text file to pick up where you left off.</p>
              <button className="btn btn-primary mt-4" onClick={createDoc} disabled={busy !== null}>New document</button>
            </div>
          )}
          {data && !noDocs && (
            <>
              <DocSection title="My documents" count={data.owned.length} empty="You haven't created any documents yet.">
                {data.owned.map((d) => <DocRow key={d.id} doc={d} onDelete={() => setToDelete(d)} />)}
              </DocSection>
              <DocSection title="Shared with me" count={data.shared.length} empty="Documents others share with you will appear here.">
                {data.shared.map((d) => <DocRow key={d.id} doc={d} shared />)}
              </DocSection>
            </>
          )}
        </div>
      </main>

      {toDelete && <DeleteDialog doc={toDelete} onCancel={() => setToDelete(null)} onConfirm={confirmDelete} />}

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center bg-canvas/80 p-6 backdrop-blur-sm">
          <div className="flex w-full max-w-lg flex-col items-center rounded-3xl border-2 border-dashed border-accent bg-accent-soft/70 px-8 py-16 text-center">
            <UploadCloud className="size-9 text-accent" aria-hidden />
            <p className="mt-3 font-serif text-xl font-medium">Drop to import</p>
            <p className="mt-1 text-[13px] text-muted">.txt, .md, or .docx · up to 5 MB</p>
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingList() {
  return (
    <div className="grid gap-2" aria-label="Loading documents">
      <div className="skeleton h-5 w-36" />
      {[0, 1, 2].map((i) => <div key={i} className="skeleton h-[74px] w-full" style={{ borderRadius: 12 }} />)}
    </div>
  );
}
