import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Navbar from "../../src/components/NavBar";
import { seedSession } from "../helpers/fixtures";
import { renderApp } from "../helpers/render";

describe("Navbar", () => {
  it("offers Login to visitors", async () => {
    renderApp(<Navbar mode="light" onToggleTheme={() => {}} />);
    expect(screen.queryByRole("button", { name: "Log out" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Login" }));
    expect(screen.getByTestId("path")).toHaveTextContent("/login");
  });

  it("shows the user's name, and logs out", async () => {
    seedSession();
    renderApp(<Navbar mode="light" onToggleTheme={() => {}} />);
    expect(screen.getByText("User 1")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(screen.queryByText("User 1")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it("highlights the current page", () => {
    renderApp(<Navbar mode="light" onToggleTheme={() => {}} />, { route: "/favorites" });
    expect(screen.getByRole("link", { name: "Favorites" })).toHaveClass("active");
    expect(screen.getByRole("link", { name: "Explore" })).not.toHaveClass("active");
  });

  it.each([
    ["light", "Switch to dark mode"],
    ["dark", "Switch to light mode"],
  ] as const)("offers the other theme in %s mode", async (mode, label) => {
    const onToggle = vi.fn();
    renderApp(<Navbar mode={mode} onToggleTheme={onToggle} />);
    await userEvent.click(screen.getByRole("button", { name: label }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it("opens the mobile menu, and closes it after navigating", async () => {
    renderApp(<Navbar mode="light" onToggleTheme={() => {}} />);
    const toggle = screen.getByRole("button", { name: "Toggle navigation menu" });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("link", { name: "Favorites" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
