import type { Client } from "@libsql/client";
import { hashPassword } from "./auth";

export const DEMO_PASSWORD = "inkwell-demo";

const USERS = [
  { id: "user-alice", name: "Alice Chen", email: "alice@inkwell.dev", color: "#6366f1" },
  { id: "user-bob", name: "Bob Okafor", email: "bob@inkwell.dev", color: "#f59e0b" },
  { id: "user-carol", name: "Carol Ruiz", email: "carol@inkwell.dev", color: "#10b981" },
];

const PLANNING_NOTES = `
<h1>Q3 Planning Notes</h1>
<p>Working notes for the quarter. Everyone on the team can add to this document, so <strong>edit freely</strong> and keep it tidy.</p>
<h2>Goals</h2>
<ul>
  <li><strong>Ship sharing</strong> for the editor, including viewer and editor roles</li>
  <li>Cut median page load below <em>1.5 seconds</em></li>
  <li>Reach 500 weekly active writers</li>
</ul>
<h2>Milestones</h2>
<ol>
  <li>Week 2: design review and API freeze</li>
  <li>Week 6: private beta with five teams</li>
  <li>Week 10: public launch</li>
</ol>
<h2>Risks</h2>
<blockquote>Scope creep is the biggest threat. If a feature is not on this list, it waits for Q4.</blockquote>
<p>Questions? Ping <a href="https://example.com/team">the planning channel</a>.</p>
`;

const ONBOARDING = `
<h1>Onboarding Checklist</h1>
<p>Welcome aboard! Work through this list during your <strong>first week</strong>.</p>
<h2>Day one</h2>
<ul>
  <li>Get your laptop and accounts set up</li>
  <li>Join the team channels</li>
  <li>Say hello to your buddy</li>
</ul>
<h2>By Friday</h2>
<ol>
  <li>Ship a small change to production</li>
  <li>Read the <em>engineering handbook</em></li>
  <li>Book a one-on-one with your manager</li>
</ol>
<p style="text-align: center">Questions are always welcome.</p>
`;

export async function seedUsers(db: Client): Promise<void> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  await db.batch(
    USERS.map((user) => ({
      sql: "INSERT OR IGNORE INTO users (id, email, name, color, password_hash) VALUES (?, ?, ?, ?, ?)",
      args: [user.id, user.email, user.name, user.color, passwordHash],
    })),
    "write",
  );
}

/** Inserts the two sample documents, but only into an empty documents table. */
export async function seedDocuments(db: Client): Promise<void> {
  const { rows } = await db.execute("SELECT COUNT(*) AS count FROM documents");
  if (Number(rows[0].count) > 0) return;

  const now = new Date().toISOString();
  const [alice, bob, carol] = USERS;
  const insertDocument = (id: string, title: string, content: string, ownerId: string) => ({
    sql: "INSERT OR IGNORE INTO documents (id, title, content, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    args: [id, title, content.trim(), ownerId, now, now],
  });
  const insertShare = (documentId: string, userId: string, role: string) => ({
    sql: "INSERT OR IGNORE INTO document_shares (document_id, user_id, role, created_at) VALUES (?, ?, ?, ?)",
    args: [documentId, userId, role, now],
  });

  await db.batch(
    [
      insertDocument("doc-q3-planning", "Q3 Planning Notes", PLANNING_NOTES, alice.id),
      insertDocument("doc-onboarding", "Onboarding Checklist", ONBOARDING, bob.id),
      insertShare("doc-q3-planning", bob.id, "editor"),
      insertShare("doc-q3-planning", carol.id, "viewer"),
      insertShare("doc-onboarding", alice.id, "viewer"),
    ],
    "write",
  );
}
