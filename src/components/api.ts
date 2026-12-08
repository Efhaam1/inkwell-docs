import type { ApiError } from "@/lib/types";

export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: ApiError["code"],
  ) {
    super(message);
  }
}

interface Options extends Omit<RequestInit, "body"> {
  json?: unknown;
  body?: BodyInit;
  /** Skip the global "401 → /login" redirect (used by the login form). */
  noAuthRedirect?: boolean;
}

/** Small fetch wrapper: JSON in/out, typed errors, 401 → /login. */
export async function api<T = void>(url: string, opts: Options = {}): Promise<T> {
  const { json, noAuthRedirect, headers, ...rest } = opts;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiClientError("Can't reach the server. Check your connection.", 0);
  }
  if (res.status === 401 && !noAuthRedirect && typeof window !== "undefined") {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
    throw new ApiClientError("Your session has expired.", 401, "UNAUTHORIZED");
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ApiError | null;
    throw new ApiClientError(data?.error ?? `Request failed (${res.status})`, res.status, data?.code);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
