"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

interface Props {
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}

/** Modal built on native <dialog>: focus trap, Escape, and inert background come for free. Mount to open. */
export function Dialog({ title, description, onClose, children, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dlg"
      style={wide ? { width: "min(94vw, 36rem)" } : undefined}
      aria-labelledby="dlg-title"
      aria-describedby={description ? "dlg-desc" : undefined}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="dlg-title" className="text-base font-semibold">{title}</h2>
            {description && <p id="dlg-desc" className="mt-1 text-[13px] text-muted">{description}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="-m-1 rounded-md p-1.5 text-muted hover:bg-sunken hover:text-ink">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
