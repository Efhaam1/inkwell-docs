"use client";

import Link from "next/link";
import { Trash2, Users } from "lucide-react";
import type { DocSummary } from "@/lib/types";
import { Avatar } from "../avatar";
import { relativeTime } from "../format";

export function RoleBadge({ role }: { role: DocSummary["role"] }) {
  const styles = role === "editor" ? "bg-accent-soft text-accent" : role === "viewer" ? "bg-sunken text-muted" : "bg-sunken text-ink";
  return <span className={`badge ${styles}`}>{role === "owner" ? "Owner" : role === "editor" ? "Can edit" : "View only"}</span>;
}

export function DocRow({ doc, shared, onDelete }: { doc: DocSummary; shared?: boolean; onDelete?: () => void }) {
  return (
    <li className="group relative">
      <Link
        href={`/documents/${doc.id}`}
        className="flex items-center gap-4 rounded-xl border border-line bg-surface px-4 py-3.5 pr-14 transition-all hover:border-line-strong hover:shadow-paper"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-[17px] leading-snug font-medium">{doc.title}</p>
          <p className="mt-0.5 truncate text-[13px] text-muted">{doc.excerpt || "Empty document"}</p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-faint">
            <span>Edited {relativeTime(doc.updatedAt)}</span>
            {!shared && doc.sharedWithCount > 0 && (
              <span className="inline-flex items-center gap-1"><Users className="size-3" aria-hidden />Shared with {doc.sharedWithCount}</span>
            )}
          </p>
        </div>
        {shared && (
          <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-3">
            <span className="flex items-center gap-1.5 text-xs text-muted"><Avatar user={doc.owner} size={22} /><span className="hidden sm:inline">{doc.owner.name}</span></span>
            <RoleBadge role={doc.role} />
          </div>
        )}
      </Link>
      {onDelete && (
        <button
          onClick={onDelete}
          aria-label={`Delete ${doc.title}`}
          className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-2 text-faint transition-colors hover:bg-danger-soft hover:text-danger focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </li>
  );
}
