"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { AlertTriangle, ArrowLeft, Eye } from "lucide-react";
import type { DocDetail, PublicUser, SharesResponse } from "@/lib/types";
import { api } from "../api";
import { useDocumentSaver } from "@/hooks/use-document-saver";
import { Toolbar } from "./toolbar";
import { TitleInput } from "./title-input";
import { SaveIndicator } from "./save-indicator";
import { Collaborators } from "./collaborators";
import { ShareDialog } from "./share-dialog";
import { OverflowMenu } from "./overflow-menu";
import { UserMenu } from "../user-menu";
import { Share2 } from "lucide-react";

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

export function DocumentEditor({ doc, user }: { doc: DocDetail; user: PublicUser }) {
  const canEdit = doc.role !== "viewer";
  const isOwner = doc.role === "owner";
  const saver = useDocumentSaver(doc.id, doc.updatedAt, canEdit);
  const queueRef = useRef(saver.queue);
  useEffect(() => { queueRef.current = saver.queue; });

  const [shares, setShares] = useState<SharesResponse | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [words, setWords] = useState(0);

  useEffect(() => {
    api<SharesResponse>(`/api/documents/${doc.id}/shares`).then(setShares).catch(() => {});
  }, [doc.id]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: canEdit,
    content: doc.content,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      Placeholder.configure({ placeholder: "Start writing…" }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    editorProps: { attributes: { class: "doc-prose", "aria-label": "Document body", spellcheck: "true" } },
    onCreate: ({ editor: e }) => setWords(countWords(e.getText())),
    onUpdate: ({ editor: e }) => {
      setWords(countWords(e.getText()));
      queueRef.current({ content: e.getHTML() });
    },
    onBlur: () => saver.flush(),
  });

  return (
    <div className="flex h-dvh flex-col">
      <header className="z-30 border-b border-line bg-surface">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
          <Link href="/" aria-label="Back to documents" className="btn btn-ghost size-9 shrink-0 p-0" data-tip="All documents"><ArrowLeft className="size-4" /></Link>
          <TitleInput
            title={doc.title}
            readOnly={!canEdit}
            onCommit={(title) => saver.queue({ title }, true)}
          />
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {!canEdit && (
              <span className="badge gap-1 bg-warn-soft text-warn"><Eye className="size-3" aria-hidden />View only</span>
            )}
            {canEdit && <SaveIndicator status={saver.status} error={saver.error} />}
            {shares && <Collaborators owner={shares.owner} shares={shares.shares} />}
            {isOwner ? (
              <button className="btn btn-primary" onClick={() => setShareOpen(true)}><Share2 className="size-4" aria-hidden /><span className="max-sm:hidden">Share</span></button>
            ) : (
              <span className="hidden text-xs text-muted md:inline">Shared by {doc.owner.name}</span>
            )}
            <OverflowMenu docId={doc.id} canEdit={canEdit} onImport={(html) => editor?.chain().focus().insertContent(html).run()} />
            <UserMenu user={user} />
          </div>
        </div>
        {canEdit && editor && <div className="border-t border-line bg-canvas/60"><Toolbar editor={editor} /></div>}
      </header>

      {saver.status === "conflict" && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-b border-warn/20 bg-warn-soft px-4 py-2.5 text-[13px] text-warn">
          <span className="inline-flex items-center gap-2"><AlertTriangle className="size-4" aria-hidden />This document was changed by someone else. Your latest edits weren&apos;t saved.</span>
          <button className="btn h-7 px-2.5" onClick={() => window.location.reload()}>Reload</button>
        </div>
      )}

      <main className="flex-1 overflow-y-auto bg-canvas px-3 py-6 sm:px-6 sm:py-10" onClick={() => editor?.commands.focus()}>
        <article
          className="mx-auto min-h-full max-w-[816px] rounded-sm border border-line/70 bg-surface px-6 py-10 shadow-paper sm:px-16 sm:py-16"
          onClick={(e) => e.stopPropagation()}
        >
          <EditorContent editor={editor} />
        </article>
      </main>

      <footer className="flex h-8 items-center justify-between border-t border-line bg-surface px-4 text-xs text-muted">
        <span className="tabular-nums">{words} {words === 1 ? "word" : "words"}</span>
        <span>{canEdit ? "Changes save automatically" : "You can read but not edit this document"}</span>
      </footer>

      {shareOpen && shares && (
        <ShareDialog docId={doc.id} data={shares} onChange={setShares} onClose={() => setShareOpen(false)} />
      )}
    </div>
  );
}
