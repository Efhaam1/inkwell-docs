import { describe, expect, it } from "vitest";
import { htmlToText, sanitizeContent } from "@/lib/sanitize";

describe("sanitizeContent", () => {
  it("keeps allowlisted formatting and text alignment", () => {
    const html = '<h2 style="text-align:center">Hi</h2><p><strong>a</strong> <em>b</em> <u>c</u> <s>d</s></p>';
    expect(sanitizeContent(html)).toBe(html);
  });

  it("drops disallowed styles, attributes, tags and unsafe links", () => {
    const html =
      '<p style="color:red;text-align:right" onclick="x()">a</p><iframe src="x"></iframe><a href="javascript:alert(1)">l</a>';
    const clean = sanitizeContent(html);
    expect(clean).toContain('<p style="text-align:right">a</p>');
    expect(clean).not.toMatch(/color|onclick|iframe|javascript/);
  });

  it("marks links as noopener", () => {
    expect(sanitizeContent('<a href="https://example.com" target="_blank">x</a>')).toContain("noopener");
  });
});

describe("htmlToText", () => {
  it("separates blocks and decodes entities", () => {
    expect(htmlToText("<h1>Title</h1><p>a &amp; b</p><ul><li>x</li><li>y</li></ul>")).toBe("Title a & b x y");
  });
});
