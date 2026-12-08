import type { Client } from "@libsql/client";
import { beforeEach, describe, expect, it } from "vitest";
import {
  addShare,
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  listShares,
  makeExcerpt,
  removeShare,
  updateDocument,
} from "@/lib/documents";
import { createTestDb } from "@/lib/db";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";

const ALICE = "user-alice";
const BOB = "user-bob";
const CAROL = "user-carol";

let db: Client;

beforeEach(async () => {
  db = await createTestDb();
});

describe("access control", () => {
  it("lets the owner share, a viewer read but not edit, and hides the doc from others", async () => {
    const doc = await createDocument(db, ALICE, { title: "Plan", content: "<p>hello</p>" });
    await addShare(db, ALICE, doc.id, { email: "bob@inkwell.dev", role: "viewer" });

    expect((await getDocument(db, BOB, doc.id)).role).toBe("viewer");
    await expect(updateDocument(db, BOB, doc.id, { title: "Hacked" })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(getDocument(db, CAROL, doc.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(updateDocument(db, CAROL, doc.id, { title: "x" })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("lets an editor change the document but not share or delete it", async () => {
    const doc = await createDocument(db, ALICE, {});
    await addShare(db, ALICE, doc.id, { email: "bob@inkwell.dev", role: "editor" });

    const updated = await updateDocument(db, BOB, doc.id, { title: "By Bob" });
    expect(updated.title).toBe("By Bob");
    await expect(addShare(db, BOB, doc.id, { email: "carol@inkwell.dev", role: "viewer" })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(deleteDocument(db, BOB, doc.id)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("only lets the owner delete, and removes shares with it", async () => {
    const doc = await createDocument(db, ALICE, {});
    await addShare(db, ALICE, doc.id, { email: "bob@inkwell.dev", role: "viewer" });
    await deleteDocument(db, ALICE, doc.id);

    await expect(getDocument(db, ALICE, doc.id)).rejects.toBeInstanceOf(NotFoundError);
    expect((await listDocuments(db, BOB)).shared).toHaveLength(0);
  });
});

describe("listing", () => {
  it("separates owned and shared documents, newest first, with excerpts and share counts", async () => {
    const older = await createDocument(db, ALICE, { title: "Older", content: "<h1>Heading</h1><p>Body text</p>" });
    const newer = await createDocument(db, ALICE, { title: "Newer" });
    const bobs = await createDocument(db, BOB, { title: "Bob's" });
    await addShare(db, ALICE, older.id, { email: "bob@inkwell.dev", role: "editor" });
    await addShare(db, BOB, bobs.id, { email: "alice@inkwell.dev", role: "viewer" });
    await updateDocument(db, ALICE, newer.id, { content: "<p>fresh</p>" });

    const alice = await listDocuments(db, ALICE);
    expect(alice.owned.map((d) => d.title)).toEqual(["Newer", "Older"]);
    expect(alice.owned[1]).toMatchObject({ excerpt: "Heading Body text", sharedWithCount: 1, role: "owner" });
    expect(alice.shared).toHaveLength(1);
    expect(alice.shared[0]).toMatchObject({ title: "Bob's", role: "viewer", owner: { id: BOB } });

    const bob = await listDocuments(db, BOB);
    expect(bob.shared[0]).toMatchObject({ title: "Older", role: "editor" });
  });

  it("truncates long excerpts to 160 characters", () => {
    const excerpt = makeExcerpt(`<p>${"word ".repeat(100)}</p>`);
    expect(excerpt.length).toBeLessThanOrEqual(160);
    expect(excerpt.endsWith("…")).toBe(true);
  });
});

describe("updating", () => {
  it("sanitizes content on write", async () => {
    const doc = await createDocument(db, ALICE, {});
    const updated = await updateDocument(db, ALICE, doc.id, { content: '<p>ok</p><script>alert(1)</script>' });
    expect(updated.content).toBe("<p>ok</p>");
  });

  it("detects stale writes via baseUpdatedAt", async () => {
    const doc = await createDocument(db, ALICE, {});
    const first = await updateDocument(db, ALICE, doc.id, { title: "One", baseUpdatedAt: doc.updatedAt });
    expect(first.updatedAt).not.toBe(doc.updatedAt);

    await expect(
      updateDocument(db, ALICE, doc.id, { title: "Two", baseUpdatedAt: doc.updatedAt }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect((await getDocument(db, ALICE, doc.id)).title).toBe("One");
  });
});

describe("shares", () => {
  it("upserts the role, lists collaborators and removes them", async () => {
    const doc = await createDocument(db, ALICE, {});
    await addShare(db, ALICE, doc.id, { email: "bob@inkwell.dev", role: "viewer" });
    const entry = await addShare(db, ALICE, doc.id, { email: "bob@inkwell.dev", role: "editor" });
    expect(entry).toMatchObject({ role: "editor", user: { id: BOB } });

    const { owner, shares } = await listShares(db, BOB, doc.id);
    expect(owner.id).toBe(ALICE);
    expect(shares).toHaveLength(1);

    await removeShare(db, ALICE, doc.id, BOB);
    await expect(getDocument(db, BOB, doc.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(removeShare(db, ALICE, doc.id, BOB)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects unknown emails and sharing with the owner", async () => {
    const doc = await createDocument(db, ALICE, {});
    await expect(addShare(db, ALICE, doc.id, { email: "nobody@x.dev", role: "viewer" })).rejects.toThrow(
      "No user with that email",
    );
    await expect(addShare(db, ALICE, doc.id, { email: "alice@inkwell.dev", role: "viewer" })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });
});
