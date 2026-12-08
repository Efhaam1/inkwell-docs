import { IMPORT_ACCEPT, IMPORT_MAX_BYTES } from "@/lib/types";

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function relativeTime(iso: string, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return "just now";
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), "day");
  return new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
}

/** Client-side pre-check for imports (the server validates again); returns a message, or null if OK. */
export function importFileError(file: File): string | null {
  const dot = file.name.lastIndexOf(".");
  const extension = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
  if (!IMPORT_ACCEPT.split(",").includes(extension)) return "Unsupported file. Use .txt, .md, or .docx.";
  if (file.size > IMPORT_MAX_BYTES) return "That file is over 5 MB.";
  return null;
}
