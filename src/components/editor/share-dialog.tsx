"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, X } from "lucide-react";
import type { PublicUser, ShareEntry, ShareRole, SharesResponse } from "@/lib/types";
import { api, errorMessage } from "../api";
import { Avatar } from "../avatar";
import { Dialog } from "../dialog";
import { useToast } from "../toast";

interface Props { docId: string; data: SharesResponse; onChange: (d: SharesResponse) => void; onClose: () => void }

function RoleSelect({ value, onChange, label, disabled }: { value: ShareRole; onChange: (r: ShareRole) => void; label: string; disabled?: boolean }) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as ShareRole)}
      className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-[13px]"
    >
      <option value="viewer">Viewer</option>
      <option value="editor">Editor</option>
    </select>
  );
}

export function ShareDialog({ docId, data, onChange, onClose }: Props) {
  const toast = useToast();
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    api<{ users: PublicUser[] }>("/api/users").then((r) => setUsers(r.users)).catch(() => {});
  }, []);

  const suggestions = useMemo(() => {
    const taken = new Set(data.shares.map((s) => s.user.id));
    const q = email.trim().toLowerCase();
    return users.filter((u) => !taken.has(u.id) && u.id !== data.owner.id && (!q || u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)));
  }, [users, data, email]);

  function upsert(entry: ShareEntry) {
    const others = data.shares.filter((s) => s.user.id !== entry.user.id);
    const existing = data.shares.findIndex((s) => s.user.id === entry.user.id);
    const shares = existing >= 0 ? data.shares.map((s) => (s.user.id === entry.user.id ? entry : s)) : [...others, entry];
    onChange({ ...data, shares });
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const target = email.trim();
    if (!target) return setError("Enter an email address.");
    setBusy(true);
    setError(null);
    try {
      const entry = await api<ShareEntry>(`/api/documents/${docId}/shares`, { method: "POST", json: { email: target, role } });
      upsert(entry);
      setEmail("");
      toast.success(`Shared with ${entry.user.name}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function changeRole(entry: ShareEntry, next: ShareRole) {
    setError(null);
    try {
      upsert(await api<ShareEntry>(`/api/documents/${docId}/shares`, { method: "POST", json: { email: entry.user.email, role: next } }));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function remove(entry: ShareEntry) {
    setError(null);
    try {
      await api(`/api/documents/${docId}/shares/${entry.user.id}`, { method: "DELETE" });
      onChange({ ...data, shares: data.shares.filter((s) => s.user.id !== entry.user.id) });
      toast.success(`Removed ${entry.user.name}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Dialog title="Share document" description="People you add can open this document. Editors can change it; viewers can only read." onClose={onClose} wide>
      <form onSubmit={add} className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1 basis-48">
          <input
            className="input"
            type="email"
            placeholder="Add people by email"
            aria-label="Email address"
            autoComplete="off"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(null); }}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 120)}
          />
          {focused && suggestions.length > 0 && (
            <ul role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-full z-10 mt-1 max-h-48 overflow-auto rounded-xl border border-line bg-surface p-1 shadow-pop">
              {suggestions.map((u) => (
                <li key={u.id} role="option" aria-selected={false}>
                  <button type="button" className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-sunken" onMouseDown={(e) => e.preventDefault()} onClick={() => { setEmail(u.email); setFocused(false); }}>
                    <Avatar user={u} size={24} />
                    <span className="min-w-0"><span className="block text-[13px] leading-tight">{u.name}</span><span className="block truncate text-xs text-muted">{u.email}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <RoleSelect label="Role for new person" value={role} onChange={setRole} />
        <button className="btn btn-primary h-10" disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" aria-hidden />}Add</button>
      </form>
      {error && <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}

      <h3 className="mt-5 mb-1 text-xs font-semibold tracking-wide text-muted uppercase">People with access</h3>
      <ul className="-mx-1">
        <li className="flex items-center gap-3 rounded-lg px-1 py-2">
          <Avatar user={data.owner} size={32} />
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{data.owner.name}</span><span className="block truncate text-xs text-muted">{data.owner.email}</span></span>
          <span className="px-2 text-[13px] text-muted">Owner</span>
        </li>
        {data.shares.map((s) => (
          <li key={s.user.id} className="flex items-center gap-3 rounded-lg px-1 py-2">
            <Avatar user={s.user} size={32} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{s.user.name}</span><span className="block truncate text-xs text-muted">{s.user.email}</span></span>
            <RoleSelect label={`Role for ${s.user.name}`} value={s.role} onChange={(r) => changeRole(s, r)} />
            <button className="rounded-lg p-2 text-faint hover:bg-danger-soft hover:text-danger" aria-label={`Remove ${s.user.name}`} onClick={() => remove(s)}><X className="size-4" /></button>
          </li>
        ))}
        {data.shares.length === 0 && <li className="px-1 py-3 text-[13px] text-muted">Only you can see this document.</li>}
      </ul>
      <div className="mt-4 flex justify-end"><button className="btn" onClick={onClose}>Done</button></div>
    </Dialog>
  );
}
