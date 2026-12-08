"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api, errorMessage } from "./api";
import { Avatar, Logo } from "./avatar";

const DEMO_PASSWORD = "inkwell-demo";
const DEMO = [
  { name: "Alice Chen", email: "alice@inkwell.dev", color: "#6366f1", note: "Owns Q3 Planning Notes" },
  { name: "Bob Okafor", email: "bob@inkwell.dev", color: "#f59e0b", note: "Editor on Alice's notes" },
  { name: "Carol Ruiz", email: "carol@inkwell.dev", color: "#10b981", note: "Viewer on Alice's notes" },
];

export function LoginView() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function signIn(e: string, p: string, key: string) {
    setError(null);
    setPending(key);
    try {
      await api("/api/auth/login", { method: "POST", json: { email: e, password: p }, noAuthRedirect: true });
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setPending(null);
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-5 py-12 lg:grid-cols-[1fr_26rem] lg:gap-20">
      <section className="rise">
        <Logo size={28} />
        <h1 className="mt-8 max-w-md font-serif text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl">
          A quiet place to write together.
        </h1>
        <p className="mt-4 max-w-sm text-[15px] text-muted">
          Draft, share, and refine documents with the people you work with. Pick a demo account to look around.
        </p>

        <ul className="mt-8 grid max-w-md gap-2" aria-label="Demo accounts">
          {DEMO.map((u) => (
            <li key={u.email}>
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => signIn(u.email, DEMO_PASSWORD, u.email)}
                className="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 text-left transition-all hover:border-line-strong hover:shadow-paper disabled:opacity-60"
              >
                <Avatar user={u} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{u.name}</span>
                  <span className="block truncate text-xs text-muted">{u.email} · {u.note}</span>
                </span>
                {pending === u.email ? (
                  <Loader2 className="size-4 animate-spin text-muted" aria-label="Signing in" />
                ) : (
                  <span className="text-xs font-medium text-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Continue
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rise rounded-2xl border border-line bg-surface p-6 shadow-paper" style={{ animationDelay: "60ms" }}>
        <h2 className="text-base font-semibold">Sign in with email</h2>
        <form
          className="mt-4 grid gap-4"
          onSubmit={(e) => { e.preventDefault(); signIn(email, password, "form"); }}
        >
          <label className="grid gap-1.5 text-[13px] font-medium">
            Email
            <input className="input font-normal" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          </label>
          <label className="grid gap-1.5 text-[13px] font-medium">
            Password
            <input className="input font-normal" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>
          )}
          <button className="btn btn-primary h-10" disabled={pending !== null}>
            {pending === "form" && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Sign in
          </button>
        </form>
        <p className="mt-4 text-xs text-muted">Demo password for all accounts: <code className="rounded bg-sunken px-1 py-0.5">{DEMO_PASSWORD}</code></p>
      </section>
    </main>
  );
}
