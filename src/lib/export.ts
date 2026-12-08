import TurndownService from "turndown";
import type { DocDetail } from "./types";

export type ExportFormat = "md" | "html";

const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", bulletListMarker: "-" });
turndown.addRule("strikethrough", {
  filter: ["s"],
  replacement: (content) => `~~${content}~~`,
});

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function standaloneHtml(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>body{max-width:44rem;margin:2rem auto;padding:0 1rem;font:16px/1.6 system-ui,sans-serif}blockquote{margin-left:0;padding-left:1rem;border-left:3px solid #ccc;color:#555}pre,code{background:#f4f4f5}pre{padding:.75rem;overflow:auto}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

function safeFilename(title: string): string {
  return title.replace(/[^\w .-]+/g, "_").trim().slice(0, 100) || "document";
}

export function exportDocument(doc: DocDetail, format: ExportFormat) {
  const isMarkdown = format === "md";
  const body = isMarkdown ? `${turndown.turndown(doc.content)}\n` : standaloneHtml(doc.title, doc.content);
  const filename = `${safeFilename(doc.title)}.${format}`;
  return {
    body,
    contentType: isMarkdown ? "text/markdown; charset=utf-8" : "text/html; charset=utf-8",
    disposition: `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(`${doc.title}.${format}`)}`,
  };
}
