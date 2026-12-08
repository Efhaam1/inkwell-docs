import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createClient, type Client } from "@libsql/client";
import { seedDocuments, seedUsers } from "./seed";

const DEFAULT_URL = "file:./data/inkwell.db";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    password_hash TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    owner_id TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS document_shares (
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id),
    role TEXT NOT NULL CHECK(role IN ('viewer','editor')),
    created_at TEXT NOT NULL,
    PRIMARY KEY (document_id, user_id)
  )`,
  "CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id)",
  "CREATE INDEX IF NOT EXISTS idx_shares_user ON document_shares(user_id)",
];

async function open(url: string, authToken?: string): Promise<Client> {
  if (url.startsWith("file:") && !url.startsWith("file::memory:")) {
    mkdirSync(dirname(url.slice("file:".length)), { recursive: true });
  }
  const db = createClient({ url, authToken });
  await db.execute("PRAGMA foreign_keys = ON");
  await db.batch(SCHEMA, "write");
  await seedUsers(db);
  return db;
}

/** Fresh, isolated in-memory database with schema and demo users (no sample documents). For tests. */
export function createTestDb(): Promise<Client> {
  return open("file::memory:");
}

async function openAppDb(): Promise<Client> {
  const db = await open(
    process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || DEFAULT_URL,
    process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN,
  );
  await seedDocuments(db);
  return db;
}

// Cached on globalThis so dev-mode module reloads reuse one connection and run init once.
const globalForDb = globalThis as typeof globalThis & { __inkwellDb?: Promise<Client> };

/** Shared application database; migrates and seeds on first use. */
export function getDb(): Promise<Client> {
  if (!globalForDb.__inkwellDb) {
    globalForDb.__inkwellDb = openAppDb().catch((error) => {
      globalForDb.__inkwellDb = undefined;
      throw error;
    });
  }
  return globalForDb.__inkwellDb;
}
