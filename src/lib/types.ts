// Shared contract between API routes (server) and UI (client).
// Do not change shapes without updating both sides.

export type Role = "owner" | "editor" | "viewer";
export type ShareRole = Exclude<Role, "owner">;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  color: string; // hex accent used for avatars
}

export interface DocSummary {
  id: string;
  title: string;
  updatedAt: string; // ISO
  createdAt: string; // ISO
  owner: PublicUser;
  role: Role; // the CURRENT user's role on this doc
  excerpt: string; // plain-text preview, <= 160 chars
  sharedWithCount: number;
}

export interface DocDetail {
  id: string;
  title: string;
  content: string; // sanitized HTML
  updatedAt: string;
  createdAt: string;
  owner: PublicUser;
  role: Role;
}

export interface ShareEntry {
  user: PublicUser;
  role: ShareRole;
  createdAt: string;
}

export interface SharesResponse {
  owner: PublicUser;
  shares: ShareEntry[];
}

export interface DocListResponse {
  owned: DocSummary[];
  shared: DocSummary[];
}

export interface ApiError {
  error: string; // human-readable message safe to show in UI
  code?: "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION" | "CONFLICT" | "UNSUPPORTED_FILE" | "TOO_LARGE" | "INTERNAL";
  details?: unknown;
}

export const IMPORT_ACCEPT = ".txt,.md,.markdown,.docx";
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const TITLE_MAX = 200;
export const CONTENT_MAX_BYTES = 1024 * 1024;
