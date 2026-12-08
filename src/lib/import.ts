import mammoth from "mammoth";
import { marked } from "marked";
import { TooLargeError, UnsupportedFileError } from "./errors";
import { sanitizeContent } from "./sanitize";
import { IMPORT_MAX_BYTES, TITLE_MAX } from "./types";

type Converter = (bytes: Buffer) => Promise<string>;

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const convertText: Converter = async (bytes) =>
  bytes
    .toString("utf8")
    .replace(/^﻿/, "")
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`)
    .join("");

const convertMarkdown: Converter = async (bytes) => marked.parse(bytes.toString("utf8"), { async: false });

const convertDocx: Converter = async (bytes) => {
  try {
    return (await mammoth.convertToHtml({ buffer: bytes })).value;
  } catch {
    throw new UnsupportedFileError("This .docx file could not be read. It may be corrupted.");
  }
};

const CONVERTERS: Record<string, Converter> = {
  txt: convertText,
  md: convertMarkdown,
  markdown: convertMarkdown,
  docx: convertDocx,
};

export interface ImportedFile {
  title: string;
  html: string;
}

function splitName(filename: string): { base: string; extension: string } {
  const name = filename.split(/[\\/]/).pop() ?? "";
  const dot = name.lastIndexOf(".");
  return dot > 0
    ? { base: name.slice(0, dot), extension: name.slice(dot + 1).toLowerCase() }
    : { base: name, extension: "" };
}

export function assertWithinImportLimit(size: number): void {
  if (size > IMPORT_MAX_BYTES) {
    throw new TooLargeError(`File is too large. The limit is ${IMPORT_MAX_BYTES / 1024 / 1024}MB.`);
  }
}

/** Validates a file by extension and size, then converts it to sanitized editor HTML. */
export async function importFile(filename: string, bytes: Buffer): Promise<ImportedFile> {
  const { base, extension } = splitName(filename);
  const convert = CONVERTERS[extension];
  if (!convert) {
    throw new UnsupportedFileError("Unsupported file type. Upload a .txt, .md or .docx file.");
  }
  assertWithinImportLimit(bytes.length);
  return {
    title: base.trim().slice(0, TITLE_MAX) || "Untitled document",
    html: sanitizeContent(await convert(bytes)),
  };
}
