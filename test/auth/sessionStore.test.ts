import { describe, expect, it, vi } from "vitest";
import { clearSession, isExpired, loadSession, saveSession } from "../../src/auth/sessionStore";
import { makeSession, SESSION_KEY } from "../helpers/fixtures";

describe("sessionStore", () => {
  it("round-trips a valid session", () => {
    const session = makeSession();
    saveSession(session);
    expect(loadSession()).toEqual(session);
  });

  it("returns null when nothing is stored", () => {
    expect(loadSession()).toBeNull();
  });

  it("clears the stored session", () => {
    saveSession(makeSession());
    clearSession();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("treats a session as expired only after expiresAt", () => {
    vi.useFakeTimers({ now: 1_000 });
    expect(isExpired(makeSession({ expiresAt: 999 }))).toBe(true);
    expect(isExpired(makeSession({ expiresAt: 1_000 }))).toBe(false);
    expect(isExpired(makeSession({ expiresAt: 1_001 }))).toBe(false);
  });

  it.each([
    ["expired", JSON.stringify(makeSession({ expiresAt: 1 }))],
    ["malformed JSON", "{oops"],
    ["null", "null"],
    ["missing a user", JSON.stringify({ expiresAt: Date.now() + 60_000 })],
    ["given a non-numeric expiry", JSON.stringify({ user: {}, expiresAt: "tomorrow" })],
  ])("rejects and removes a session that is %s", (_label, raw) => {
    sessionStorage.setItem(SESSION_KEY, raw);
    expect(loadSession()).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
