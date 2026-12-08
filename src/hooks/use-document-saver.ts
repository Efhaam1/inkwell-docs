"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DocDetail } from "@/lib/types";
import { api, ApiClientError, errorMessage } from "@/components/api";

export type SaveStatus = "saved" | "dirty" | "saving" | "error" | "conflict";
type Patch = { title?: string; content?: string };

const DEBOUNCE_MS = 800;
const RETRY_MS = 5000;
// fetch rejects keepalive requests whose body exceeds 64KB; larger saves go out as plain requests.
const KEEPALIVE_MAX_CHARS = 20_000;

/**
 * Debounced, serialized autosave. Only one PATCH is in flight at a time; edits made meanwhile are
 * merged and sent after it lands, always using the baseUpdatedAt from the latest response.
 */
export function useDocumentSaver(docId: string, initialUpdatedAt: string, enabled: boolean) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const base = useRef(initialUpdatedAt);
  const pending = useRef<Patch>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef(false);
  const conflict = useRef(false);
  const runRef = useRef<() => Promise<void>>(async () => {});

  const run = useCallback(async () => {
    if (inflight.current || conflict.current) return;
    const patch = pending.current;
    if (Object.keys(patch).length === 0) return;
    pending.current = {};
    inflight.current = true;
    setStatus("saving");
    try {
      const res = await api<DocDetail>(`/api/documents/${docId}`, {
        method: "PATCH",
        json: { ...patch, baseUpdatedAt: base.current },
        keepalive: (patch.title?.length ?? 0) + (patch.content?.length ?? 0) < KEEPALIVE_MAX_CHARS,
      });
      base.current = res.updatedAt;
      inflight.current = false;
      setError(null);
      if (Object.keys(pending.current).length > 0) void runRef.current();
      else setStatus("saved");
    } catch (e) {
      inflight.current = false;
      if (e instanceof ApiClientError && e.status === 409) {
        conflict.current = true;
        setStatus("conflict");
        return;
      }
      pending.current = { ...patch, ...pending.current };
      setError(errorMessage(e));
      setStatus("error");
      const retryable = !(e instanceof ApiClientError) || e.status === 0 || e.status >= 500;
      if (retryable) {
        timer.current = setTimeout(() => void runRef.current(), RETRY_MS);
      }
    }
  }, [docId]);
  useEffect(() => { runRef.current = run; }, [run]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    void run();
  }, [run]);

  const queue = useCallback(
    (patch: Patch, immediate = false) => {
      if (!enabled || conflict.current) return;
      pending.current = { ...pending.current, ...patch };
      setStatus((s) => (s === "saving" ? s : "dirty"));
      if (timer.current) clearTimeout(timer.current);
      if (immediate) flush();
      else timer.current = setTimeout(flush, DEBOUNCE_MS);
    },
    [enabled, flush],
  );

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("blur", flush);
    window.addEventListener("beforeunload", flush);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("blur", flush);
      window.removeEventListener("beforeunload", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  return { status, error, queue, flush };
}
