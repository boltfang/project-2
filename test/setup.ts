import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

// Login waits 500ms and Explore debounces by 350ms, so allow more than the default 1s.
configure({ asyncUtilTimeout: 5_000 });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  // No test may reach the real API. Tests that need a response stub fetch themselves.
  vi.stubGlobal(
    "fetch",
    vi.fn((url: unknown) =>
      Promise.reject(new Error(`Unexpected network request: ${String(url)}`)),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
