import mammoth from "mammoth";
import { marked } from "marked";
import { TooLargeError, UnsupportedFileError } from "./errors";
import { escapeHtml, sanitizeContent } from "./sanitize";
import { CONTENT_MAX_BYTES, IMPORT_MAX_BYTES, TITLE_MAX } from "./types";

type Converter = (bytes: Buffer) => Promise<string>;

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

interface ImportedFile {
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
  const html = sanitizeContent(await convert(bytes));
  // Saving enforces the same cap, so a larger result could never be saved after import.
  if (Buffer.byteLength(html) > CONTENT_MAX_BYTES) {
    throw new TooLargeError("This file is too large to import (converted document is over 1MB).");
  }
  return { title: base.trim().slice(0, TITLE_MAX) || "Untitled document", html };
}
