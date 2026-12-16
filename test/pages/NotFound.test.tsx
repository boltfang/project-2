import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import NotFound from "../../src/pages/NotFound";
import { renderApp } from "../helpers/render";

describe("NotFound", () => {
  it("explains the problem and links back to Explore", async () => {
    renderApp(<NotFound />, { route: "/abc" });
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Back to Explore" }));
    expect(screen.getByTestId("path").textContent).toBe("/");
  });
});
