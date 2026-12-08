import { describe, expect, it } from "vitest";
import { TooLargeError, UnsupportedFileError } from "@/lib/errors";
import { importFile } from "@/lib/import";
import { CONTENT_MAX_BYTES, IMPORT_MAX_BYTES } from "@/lib/types";
import { buildDocx } from "./helpers/docx";

const bytes = (text: string) => Buffer.from(text);

describe("importFile", () => {
  it("preserves markdown headings, lists and emphasis", async () => {
    const { title, html } = await importFile("Plan.md", bytes("# Title\n\n- one\n- **two**\n\n1. a\n2. b"));
    expect(title).toBe("Plan");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<strong>two</strong>");
    expect(html).toContain("<ol>");
  });

  it("accepts the .markdown extension", async () => {
    expect((await importFile("notes.markdown", bytes("## Hi"))).html).toContain("<h2>Hi</h2>");
  });

  it("turns text into escaped paragraphs with line breaks", async () => {
    const { html } = await importFile("notes.txt", bytes("a < b & c\nsecond line\n\nnext paragraph"));
    expect(html).toBe("<p>a &lt; b &amp; c<br />second line</p><p>next paragraph</p>");
  });

  it("keeps markdown strikethrough", async () => {
    expect((await importFile("s.md", bytes("~~gone~~"))).html).toContain("<del>gone</del>");
  });

  it("strips scripts and event handlers from markdown", async () => {
    const { html } = await importFile(
      "evil.md",
      bytes('Hello <script>alert(1)</script><img src=x onerror="alert(2)"> [click](javascript:alert(3))'),
    );
    expect(html).not.toMatch(/<script|onerror|javascript:|<img/i);
    expect(html).toContain("Hello");
  });

  it("does not execute html typed into a text file", async () => {
    const { html } = await importFile("raw.txt", bytes("<script>alert(1)</script>"));
    expect(html).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
  });

  it("converts a real .docx, keeping headings and bold", async () => {
    const { title, html } = await importFile("Report.docx", buildDocx("Quarterly", "Important", "details"));
    expect(title).toBe("Report");
    expect(html).toContain("<h1>Quarterly</h1>");
    expect(html).toContain("<strong>Important</strong>");
    expect(html).toContain("details");
  });

  it("rejects a corrupted .docx", async () => {
    await expect(importFile("bad.docx", bytes("not a zip"))).rejects.toBeInstanceOf(UnsupportedFileError);
  });

  it("rejects unsupported extensions", async () => {
    await expect(importFile("photo.png", bytes("x"))).rejects.toBeInstanceOf(UnsupportedFileError);
    await expect(importFile("noextension", bytes("x"))).rejects.toBeInstanceOf(UnsupportedFileError);
  });

  it("rejects content that would exceed the saved-document limit", async () => {
    await expect(importFile("long.txt", Buffer.alloc(CONTENT_MAX_BYTES + 1, "a"))).rejects.toBeInstanceOf(TooLargeError);
  });

  it("rejects files over the size limit", async () => {
    await expect(importFile("big.txt", Buffer.alloc(IMPORT_MAX_BYTES + 1, "a"))).rejects.toBeInstanceOf(
      TooLargeError,
    );
  });
});
