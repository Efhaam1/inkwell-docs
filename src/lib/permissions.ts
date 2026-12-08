import type { Role, ShareRole } from "./types";

/** Role of a user on a document, or null when they have no access at all. */
export function resolveRole(ownerId: string, userId: string, shareRole: ShareRole | null): Role | null {
  if (ownerId === userId) return "owner";
  return shareRole;
}

export const canView = (role: Role | null): boolean => role !== null;
export const canEdit = (role: Role | null): boolean => role === "owner" || role === "editor";
export const canManage = (role: Role | null): boolean => role === "owner";
