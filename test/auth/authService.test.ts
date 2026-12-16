import { beforeEach, describe, expect, it, vi } from "vitest";
import { login, logout } from "../../src/auth/authService";
import { loadSession } from "../../src/auth/sessionStore";
import { SESSION_KEY, user1 } from "../helpers/fixtures";

const NOW = new Date("2026-01-01T00:00:00Z").getTime();

describe("authService", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
  });

  async function loginWith(email: string, password: string) {
    const result = login({ email, password });
    // Attach a handler before advancing time so a rejection is never unhandled.
    result.catch(() => {});
    await vi.advanceTimersByTimeAsync(500);
    return result;
  }

  it("logs in, saves the session and expires it after 24 hours", async () => {
    const session = await loginWith("user1@example.com", "Password1");
    expect(session.user).toEqual(user1);
    expect(session.sessionId).toMatch(/^mock-.+/);
    expect(session.expiresAt).toBe(NOW + 500 + 24 * 60 * 60 * 1000);
    expect(loadSession()).toEqual(session);
  });

  it("never exposes or stores the password", async () => {
    const session = await loginWith("user1@example.com", "Password1");
    expect(session.user).not.toHaveProperty("password");
    expect(sessionStorage.getItem(SESSION_KEY)).not.toContain("Password1");
  });

  it("ignores case and surrounding spaces in the email", async () => {
    const session = await loginWith("  USER1@Example.com ", "Password1");
    expect(session.user.id).toBe("1");
  });

  it.each([
    ["an unknown email", "nobody@example.com", "Password1"],
    ["a wrong password", "user1@example.com", "nope"],
    ["a password in the wrong case", "user1@example.com", "password1"],
    ["another user's password", "user1@example.com", "Password2"],
  ])("rejects %s with the same generic message", async (_label, email, password) => {
    await expect(loginWith(email, password)).rejects.toThrow("Invalid email or password");
    expect(loadSession()).toBeNull();
  });

  it("logout removes the session", async () => {
    await loginWith("user1@example.com", "Password1");
    logout();
    expect(loadSession()).toBeNull();
  });
});
