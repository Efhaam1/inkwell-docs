"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Italic, List, ListOrdered, Quote, Redo2, RemoveFormatting, Strikethrough, Underline, Undo2,
} from "lucide-react";

const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";
const SHIFT = MOD === "⌘" ? "⇧" : "Shift+";

function Btn({ label, shortcut, active, disabled, onClick, children }: {
  label: string; shortcut?: string; active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="tb"
      aria-label={label}
      aria-pressed={active}
      data-tip={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />;

export function Toolbar({ editor }: { editor: Editor }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      canUndo: e.can().undo(), canRedo: e.can().redo(),
      block: e.isActive("heading", { level: 1 }) ? "1" : e.isActive("heading", { level: 2 }) ? "2" : e.isActive("heading", { level: 3 }) ? "3" : "0",
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"),
      bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), quote: e.isActive("blockquote"),
      left: e.isActive({ textAlign: "left" }), center: e.isActive({ textAlign: "center" }), right: e.isActive({ textAlign: "right" }),
    }),
  });
  const c = () => editor.chain().focus();

  function setBlock(v: string) {
    if (v === "0") c().setParagraph().run();
    else c().setHeading({ level: Number(v) as 1 | 2 | 3 }).run();
  }

  return (
    <div role="toolbar" aria-label="Formatting" className="flex items-center gap-0.5 px-3 py-1.5 max-sm:overflow-x-auto sm:flex-wrap [scrollbar-width:none]">
      <Btn label="Undo" shortcut={`${MOD}Z`} disabled={!s.canUndo} onClick={() => c().undo().run()}><Undo2 className="size-4" /></Btn>
      <Btn label="Redo" shortcut={`${MOD}${SHIFT}Z`} disabled={!s.canRedo} onClick={() => c().redo().run()}><Redo2 className="size-4" /></Btn>
      <Sep />
      <select
        aria-label="Text style"
        value={s.block}
        onChange={(e) => setBlock(e.target.value)}
        className="h-8 shrink-0 rounded-md border-0 bg-transparent px-2 text-[13px] font-medium text-ink hover:bg-sunken"
      >
        <option value="0">Normal text</option>
        <option value="1">Heading 1</option>
        <option value="2">Heading 2</option>
        <option value="3">Heading 3</option>
      </select>
      <Sep />
      <Btn label="Bold" shortcut={`${MOD}B`} active={s.bold} onClick={() => c().toggleBold().run()}><Bold className="size-4" /></Btn>
      <Btn label="Italic" shortcut={`${MOD}I`} active={s.italic} onClick={() => c().toggleItalic().run()}><Italic className="size-4" /></Btn>
      <Btn label="Underline" shortcut={`${MOD}U`} active={s.underline} onClick={() => c().toggleUnderline().run()}><Underline className="size-4" /></Btn>
      <Btn label="Strikethrough" shortcut={`${MOD}${SHIFT}S`} active={s.strike} onClick={() => c().toggleStrike().run()}><Strikethrough className="size-4" /></Btn>
      <Sep />
      <Btn label="Bulleted list" shortcut={`${MOD}${SHIFT}8`} active={s.bullet} onClick={() => c().toggleBulletList().run()}><List className="size-4" /></Btn>
      <Btn label="Numbered list" shortcut={`${MOD}${SHIFT}7`} active={s.ordered} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="size-4" /></Btn>
      <Btn label="Quote" shortcut={`${MOD}${SHIFT}B`} active={s.quote} onClick={() => c().toggleBlockquote().run()}><Quote className="size-4" /></Btn>
      <Sep />
      <Btn label="Align left" shortcut={`${MOD}${SHIFT}L`} active={s.left} onClick={() => c().setTextAlign("left").run()}><AlignLeft className="size-4" /></Btn>
      <Btn label="Align center" shortcut={`${MOD}${SHIFT}E`} active={s.center} onClick={() => c().setTextAlign("center").run()}><AlignCenter className="size-4" /></Btn>
      <Btn label="Align right" shortcut={`${MOD}${SHIFT}R`} active={s.right} onClick={() => c().setTextAlign("right").run()}><AlignRight className="size-4" /></Btn>
      <Sep />
      <Btn label="Clear formatting" onClick={() => c().unsetAllMarks().clearNodes().unsetTextAlign().run()}><RemoveFormatting className="size-4" /></Btn>
    </div>
  );
}
