import type { Client } from "@libsql/client";
import type { PublicUser } from "./types";

type UserRow = {
  id: string;
  name: string;
  email: string;
  color: string;
  password_hash: string;
};

export function toPublicUser(row: Record<string, unknown>): PublicUser {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    color: String(row.color),
  };
}

export async function findUserById(db: Client, id: string): Promise<PublicUser | null> {
  const { rows } = await db.execute({ sql: "SELECT id, name, email, color FROM users WHERE id = ?", args: [id] });
  return rows[0] ? toPublicUser(rows[0]) : null;
}

export async function findUserByEmail(db: Client, email: string): Promise<PublicUser | null> {
  const { rows } = await db.execute({ sql: "SELECT id, name, email, color FROM users WHERE email = ?", args: [email] });
  return rows[0] ? toPublicUser(rows[0]) : null;
}

/** Looks a user up by email together with their password hash, for login. */
export async function findCredentials(
  db: Client,
  email: string,
): Promise<{ user: PublicUser; passwordHash: string } | null> {
  const { rows } = await db.execute({ sql: "SELECT * FROM users WHERE email = ?", args: [email] });
  if (!rows[0]) return null;
  const row = rows[0] as unknown as UserRow;
  return { user: toPublicUser(row), passwordHash: row.password_hash };
}

export async function listOtherUsers(db: Client, userId: string): Promise<PublicUser[]> {
  const { rows } = await db.execute({
    sql: "SELECT id, name, email, color FROM users WHERE id != ? ORDER BY name",
    args: [userId],
  });
  return rows.map(toPublicUser);
}
