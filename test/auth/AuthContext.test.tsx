import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../../src/auth/AuthContext";
import { loadSession } from "../../src/auth/sessionStore";
import { useAuth } from "../../src/auth/useAuth";
import { makeSession, SESSION_KEY, seedSession, user1 } from "../helpers/fixtures";

const renderAuth = () => renderHook(() => useAuth(), { wrapper: AuthProvider });

describe("AuthProvider", () => {
  it("starts logged out when there is no session", () => {
    const { result } = renderAuth();
    expect(result.current).toMatchObject({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      errorMessage: null,
    });
  });

  it("restores a saved session", () => {
    seedSession();
    const { result } = renderAuth();
    expect(result.current.user).toEqual(user1);
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("ignores an expired session", () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(makeSession({ expiresAt: 1 })));
    expect(renderAuth().result.current.isAuthenticated).toBe(false);
  });

  it("is loading during login, then authenticated", async () => {
    const { result } = renderAuth();
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.login({ email: user1.email, password: "Password1" });
    });
    expect(result.current.isLoading).toBe(true);
    await act(() => pending);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.user).toEqual(user1);
  });

  it("reports a failed login without throwing, and clears the error on a retry", async () => {
    const { result } = renderAuth();
    await act(() => result.current.login({ email: user1.email, password: "bad" }));
    expect(result.current.errorMessage).toBe("Invalid email or password");
    expect(result.current.isAuthenticated).toBe(false);

    await act(() => result.current.login({ email: user1.email, password: "Password1" }));
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.errorMessage).toBeNull();
  });

  it("logout clears both the user and the stored session", () => {
    seedSession();
    const { result } = renderAuth();
    act(() => result.current.logout());
    expect(result.current.user).toBeNull();
    expect(loadSession()).toBeNull();
  });
});

describe("useAuth", () => {
  it("throws outside an AuthProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(
      "useAuth must be used within an AuthProvider",
    );
  });
});
