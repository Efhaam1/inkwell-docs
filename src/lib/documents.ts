import { randomUUID } from "node:crypto";
import type { Client, Row } from "@libsql/client";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "./errors";
import { canEdit, canManage, resolveRole } from "./permissions";
import { htmlToText, sanitizeContent } from "./sanitize";
import type {
  DocDetail,
  DocListResponse,
  DocSummary,
  PublicUser,
  Role,
  ShareEntry,
  ShareRole,
  SharesResponse,
} from "./types";
import { findUserByEmail, toPublicUser } from "./users";

const DEFAULT_TITLE = "Untitled document";
const EXCERPT_MAX = 160;
// Excerpts only need the start of a document, so list queries avoid loading full content.
const EXCERPT_SOURCE_CHARS = 4000;

const OWNER_COLUMNS = "o.id AS o_id, o.name AS o_name, o.email AS o_email, o.color AS o_color";

function ownerOf(row: Row): PublicUser {
  return toPublicUser({ id: row.o_id, name: row.o_name, email: row.o_email, color: row.o_color });
}

export function makeExcerpt(html: string, title?: string): string {
  let text = htmlToText(html);
  // Docs usually open with their title as an H1; don't repeat it in the preview.
  if (title && text.startsWith(title)) text = text.slice(title.length).trimStart();
  return text.length <= EXCERPT_MAX ? text : `${text.slice(0, EXCERPT_MAX - 1).trimEnd()}…`;
}

interface Access {
  row: Row;
  role: Role;
}

/** Loads a document and the caller's role on it. No access at all is reported as NotFound. */
async function loadAccess(db: Client, userId: string, documentId: string): Promise<Access> {
  const { rows } = await db.execute({
    sql: `SELECT d.*, ${OWNER_COLUMNS}, s.role AS share_role
          FROM documents d
          JOIN users o ON o.id = d.owner_id
          LEFT JOIN document_shares s ON s.document_id = d.id AND s.user_id = ?
          WHERE d.id = ?`,
    args: [userId, documentId],
  });
  const row = rows[0];
  const role = row ? resolveRole(String(row.owner_id), userId, (row.share_role as ShareRole | null) ?? null) : null;
  if (!row || !role) throw new NotFoundError("Document not found");
  return { row, role };
}

function toDetail({ row, role }: Access): DocDetail {
  return {
    id: String(row.id),
    title: String(row.title),
    content: String(row.content),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    owner: ownerOf(row),
    role,
  };
}

function toSummary(row: Row, role: Role): DocSummary {
  return {
    id: String(row.id),
    title: String(row.title),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    owner: ownerOf(row),
    role,
    excerpt: makeExcerpt(String(row.content_head), String(row.title)),
    sharedWithCount: Number(row.shared_count),
  };
}

export async function listDocuments(db: Client, userId: string): Promise<DocListResponse> {
  const select = `SELECT d.id, d.title, d.created_at, d.updated_at,
                         substr(d.content, 1, ${EXCERPT_SOURCE_CHARS}) AS content_head,
                         (SELECT COUNT(*) FROM document_shares c WHERE c.document_id = d.id) AS shared_count,
                         ${OWNER_COLUMNS}`;
  const [owned, shared] = await Promise.all([
    db.execute({
      sql: `${select} FROM documents d JOIN users o ON o.id = d.owner_id
            WHERE d.owner_id = ? ORDER BY d.updated_at DESC`,
      args: [userId],
    }),
    db.execute({
      sql: `${select}, s.role AS share_role FROM documents d
            JOIN users o ON o.id = d.owner_id
            JOIN document_shares s ON s.document_id = d.id
            WHERE s.user_id = ? ORDER BY d.updated_at DESC`,
      args: [userId],
    }),
  ]);
  return {
    owned: owned.rows.map((row) => toSummary(row, "owner")),
    shared: shared.rows.map((row) => toSummary(row, row.share_role as ShareRole)),
  };
}

export async function getDocument(db: Client, userId: string, documentId: string): Promise<DocDetail> {
  return toDetail(await loadAccess(db, userId, documentId));
}

/** Throws unless the user may edit the document; used before returning import previews. */
export async function assertCanEdit(db: Client, userId: string, documentId: string): Promise<void> {
  const { role } = await loadAccess(db, userId, documentId);
  if (!canEdit(role)) throw new ForbiddenError("You have view-only access to this document");
}

export async function createDocument(
  db: Client,
  userId: string,
  input: { title?: string; content?: string },
): Promise<DocDetail> {
  const id = randomUUID();
  const now = new Date().toISOString();
  await db.execute({
    sql: "INSERT INTO documents (id, title, content, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    args: [id, input.title ?? DEFAULT_TITLE, sanitizeContent(input.content ?? ""), userId, now, now],
  });
  return getDocument(db, userId, id);
}

/** Strictly after `previous`, so back-to-back saves in the same millisecond still change updated_at. */
function nextTimestamp(previous: string): string {
  const now = Date.now();
  return new Date(Math.max(now, new Date(previous).getTime() + 1)).toISOString();
}

export async function updateDocument(
  db: Client,
  userId: string,
  documentId: string,
  input: { title?: string; content?: string; baseUpdatedAt?: string },
): Promise<DocDetail> {
  const access = await loadAccess(db, userId, documentId);
  if (!canEdit(access.role)) throw new ForbiddenError("You have view-only access to this document");

  const storedUpdatedAt = String(access.row.updated_at);
  const conflict = new ConflictError(
    "This document was changed by someone else. Reload to see the latest version.",
  );
  if (input.baseUpdatedAt !== undefined && input.baseUpdatedAt !== storedUpdatedAt) throw conflict;
  if (input.title === undefined && input.content === undefined) return toDetail(access);

  // Compare-and-swap on updated_at so a concurrent write between load and update is also a conflict.
  const result = await db.execute({
    sql: `UPDATE documents SET title = ?, content = ?, updated_at = ? WHERE id = ? AND updated_at = ?`,
    args: [
      input.title ?? String(access.row.title),
      input.content === undefined ? String(access.row.content) : sanitizeContent(input.content),
      nextTimestamp(storedUpdatedAt),
      documentId,
      storedUpdatedAt,
    ],
  });
  if (result.rowsAffected === 0) throw conflict;
  return getDocument(db, userId, documentId);
}

export async function deleteDocument(db: Client, userId: string, documentId: string): Promise<void> {
  const { role } = await loadAccess(db, userId, documentId);
  if (!canManage(role)) throw new ForbiddenError("Only the owner can delete this document");
  // Delete shares explicitly: over remote libSQL (Turso) each request runs on a fresh stream, so the
  // connection-level `PRAGMA foreign_keys = ON` from startup does not apply and ON DELETE CASCADE won't fire.
  await db.batch(
    [
      { sql: "DELETE FROM document_shares WHERE document_id = ?", args: [documentId] },
      { sql: "DELETE FROM documents WHERE id = ?", args: [documentId] },
    ],
    "write",
  );
}

function toShareEntry(row: Row): ShareEntry {
  return { user: toPublicUser(row), role: row.role as ShareRole, createdAt: String(row.created_at) };
}

async function loadShare(db: Client, documentId: string, userId: string): Promise<ShareEntry> {
  const { rows } = await db.execute({
    sql: `SELECT u.id, u.name, u.email, u.color, s.role, s.created_at
          FROM document_shares s JOIN users u ON u.id = s.user_id
          WHERE s.document_id = ? AND s.user_id = ?`,
    args: [documentId, userId],
  });
  return toShareEntry(rows[0]);
}

export async function listShares(db: Client, userId: string, documentId: string): Promise<SharesResponse> {
  const { row } = await loadAccess(db, userId, documentId);
  const { rows } = await db.execute({
    sql: `SELECT u.id, u.name, u.email, u.color, s.role, s.created_at
          FROM document_shares s JOIN users u ON u.id = s.user_id
          WHERE s.document_id = ? ORDER BY s.created_at, u.name`,
    args: [documentId],
  });
  return { owner: ownerOf(row), shares: rows.map(toShareEntry) };
}

export async function addShare(
  db: Client,
  userId: string,
  documentId: string,
  input: { email: string; role: ShareRole },
): Promise<ShareEntry> {
  const { row, role } = await loadAccess(db, userId, documentId);
  if (!canManage(role)) throw new ForbiddenError("Only the owner can share this document");

  const target = await findUserByEmail(db, input.email);
  if (!target) throw new NotFoundError("No user with that email");
  if (target.id === String(row.owner_id)) throw new ValidationError("You already own this document");

  await db.execute({
    sql: `INSERT INTO document_shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(document_id, user_id) DO UPDATE SET role = excluded.role`,
    args: [documentId, target.id, input.role, new Date().toISOString()],
  });
  return loadShare(db, documentId, target.id);
}

export async function removeShare(
  db: Client,
  userId: string,
  documentId: string,
  targetUserId: string,
): Promise<void> {
  const { role } = await loadAccess(db, userId, documentId);
  if (!canManage(role)) throw new ForbiddenError("Only the owner can change sharing");
  const result = await db.execute({
    sql: "DELETE FROM document_shares WHERE document_id = ? AND user_id = ?",
    args: [documentId, targetUserId],
  });
  if (result.rowsAffected === 0) throw new NotFoundError("That user does not have access");
}
