import { describe, expect, it } from "vitest";
import { hashPassword, signSession, verifyPassword, verifySession } from "@/lib/auth";

describe("passwords", () => {
  it("verifies the right password and rejects the wrong one", async () => {
    const hash = await hashPassword("inkwell-demo");
    expect(await verifyPassword("inkwell-demo", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("salts hashes", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });

  it("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
});

describe("session cookie", () => {
  it("round-trips a signed user id", () => {
    expect(verifySession(signSession("user-alice"))).toBe("user-alice");
  });

  it("rejects tampered or missing tokens", () => {
    const token = signSession("user-alice");
    expect(verifySession(token.replace("user-alice", "user-bob"))).toBeNull();
    expect(verifySession(`${token}x`)).toBeNull();
    expect(verifySession("nodots")).toBeNull();
    expect(verifySession(undefined)).toBeNull();
  });
});
