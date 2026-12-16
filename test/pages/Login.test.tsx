import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import Login from "../../src/pages/Login";
import { seedSession } from "../helpers/fixtures";
import { renderApp } from "../helpers/render";

async function submit(email: string, password: string) {
  await userEvent.type(screen.getByLabelText(/Email/), email);
  await userEvent.type(screen.getByLabelText(/Password/), password);
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));
}

describe("Login", () => {
  it("logs in and goes to Explore", async () => {
    renderApp(<Login />, { route: "/login" });
    await submit("user1@example.com", "Password1");
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeDisabled();
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent("/explore"));
  });

  it("shows an error and stays put when the password is wrong", async () => {
    renderApp(<Login />, { route: "/login" });
    await submit("user1@example.com", "wrong");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.getByTestId("path")).toHaveTextContent("/login");
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });

  it("requires both fields", () => {
    renderApp(<Login />, { route: "/login" });
    expect(screen.getByLabelText(/Email/)).toBeRequired();
    expect(screen.getByLabelText(/Password/)).toBeRequired();
  });

  it.each([
    ["both fields are empty", "", "", /Email/],
    ["the email is empty", "", "Password1", /Email/],
    ["the email is badly formed", "not-an-email", "Password1", /Email/],
    ["the password is empty", "user1@example.com", "", /Password/],
  ])("does not submit when %s", async (_label, email, password, invalidField) => {
    renderApp(<Login />, { route: "/login" });
    if (email) await userEvent.type(screen.getByLabelText(/Email/), email);
    if (password) await userEvent.type(screen.getByLabelText(/Password/), password);
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(screen.getByLabelText(invalidField)).toBeInvalid();
    // Submitting shows the spinner straight away, so no spinner means it was blocked.
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });

  it("redirects someone who is already logged in", async () => {
    seedSession();
    renderApp(<Login />, { route: "/login" });
    await waitFor(() => expect(screen.getByTestId("path")).toHaveTextContent("/explore"));
  });
});
