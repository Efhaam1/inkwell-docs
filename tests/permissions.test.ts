import { describe, expect, it } from "vitest";
import { canEdit, canManage, canView, resolveRole } from "@/lib/permissions";

describe("resolveRole", () => {
  it("gives the owner the owner role regardless of shares", () => {
    expect(resolveRole("u1", "u1", null)).toBe("owner");
  });

  it("uses the share role for other users", () => {
    expect(resolveRole("u1", "u2", "editor")).toBe("editor");
    expect(resolveRole("u1", "u2", "viewer")).toBe("viewer");
  });

  it("returns null when the user has no access", () => {
    expect(resolveRole("u1", "u2", null)).toBeNull();
  });
});

describe("capabilities", () => {
  it.each([
    ["owner", true, true, true],
    ["editor", true, true, false],
    ["viewer", true, false, false],
    [null, false, false, false],
  ] as const)("%s => view %s, edit %s, manage %s", (role, view, edit, manage) => {
    expect(canView(role)).toBe(view);
    expect(canEdit(role)).toBe(edit);
    expect(canManage(role)).toBe(manage);
  });
});
