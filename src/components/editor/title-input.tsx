"use client";

import { useState } from "react";
import { TITLE_MAX } from "@/lib/types";
import { useToast } from "../toast";

export function TitleInput({ title, readOnly, onCommit }: { title: string; readOnly: boolean; onCommit: (t: string) => void }) {
  const [value, setValue] = useState(title);
  const [saved, setSaved] = useState(title);
  const toast = useToast();

  function commit() {
    const next = value.trim();
    if (!next) {
      toast.error("A document needs a title.");
      setValue(saved);
      return;
    }
    if (next.length > TITLE_MAX) {
      toast.error(`Titles can be up to ${TITLE_MAX} characters.`);
      setValue(saved);
      return;
    }
    setValue(next);
    if (next !== saved) {
      setSaved(next);
      onCommit(next);
    }
  }

  const cls = "min-w-0 flex-1 truncate rounded-md px-2 py-1 font-serif text-[19px] font-medium tracking-tight";
  if (readOnly) return <h1 className={cls}>{title}</h1>;
  return (
    <input
      aria-label="Document title"
      className={`${cls} border border-transparent bg-transparent hover:border-line focus:border-accent focus:bg-surface`}
      value={value}
      maxLength={TITLE_MAX + 20}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") { setValue(saved); e.currentTarget.blur(); }
      }}
      placeholder="Untitled document"
    />
  );
}
