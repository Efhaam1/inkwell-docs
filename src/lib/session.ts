import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./constants";
import { getDb } from "./db";
import { signSession, verifySession } from "./auth";
import { UnauthorizedError } from "./errors";
import type { PublicUser } from "./types";
import { findUserById } from "./users";

/** The signed-in user, or null. For server components and route handlers. */
export async function getCurrentUser(): Promise<PublicUser | null> {
  const userId = verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return findUserById(await getDb(), userId);
}

/** For route handlers: the signed-in user, or throws UnauthorizedError (mapped to 401). */
export async function requireUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export async function startSession(userId: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, signSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
