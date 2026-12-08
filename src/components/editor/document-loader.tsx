"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { DocDetail, PublicUser } from "@/lib/types";
import { api, ApiClientError, errorMessage } from "../api";
import { DocumentEditor } from "./document-editor";

type State = { s: "loading" } | { s: "error"; message: string; status?: number } | { s: "ready"; doc: DocDetail };

export function DocumentLoader({ id, user }: { id: string; user: PublicUser }) {
  const [state, setState] = useState<State>({ s: "loading" });

  useEffect(() => {
    let live = true;
    api<DocDetail>(`/api/documents/${id}`)
      .then((doc) => live && setState({ s: "ready", doc }))
      .catch((e) => live && setState({ s: "error", message: errorMessage(e), status: e instanceof ApiClientError ? e.status : undefined }));
    return () => { live = false; };
  }, [id]);

  if (state.s === "ready") return <DocumentEditor doc={state.doc} user={user} />;

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex h-14 items-center border-b border-line px-4">
        <Link href="/" className="btn btn-ghost -ml-2"><ArrowLeft className="size-4" aria-hidden />Documents</Link>
      </div>
      <main className="mx-auto flex w-full max-w-[816px] flex-1 flex-col px-4 py-10" aria-busy={state.s === "loading"}>
        {state.s === "loading" ? (
          <div className="rounded-sm bg-surface p-12 shadow-paper">
            <div className="skeleton h-9 w-2/3" />
            <div className="skeleton mt-8 h-4 w-full" />
            <div className="skeleton mt-3 h-4 w-11/12" />
            <div className="skeleton mt-3 h-4 w-4/5" />
          </div>
        ) : (
          <div role="alert" className="m-auto max-w-sm text-center">
            <h1 className="font-serif text-2xl font-medium">{state.status === 404 ? "Document not found" : "Couldn't open this document"}</h1>
            <p className="mt-2 text-[13px] text-muted">
              {state.status === 404 ? "It may have been deleted, or you may not have access." : state.message}
            </p>
            <Link href="/" className="btn btn-primary mt-4">Back to documents</Link>
          </div>
        )}
      </main>
    </div>
  );
}
