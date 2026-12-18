import { render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { MemoryRouter, useLocation, type Location } from "react-router";
import { AuthProvider } from "../../src/auth/AuthContext";
import { FavoritesProvider } from "../../src/favorites/FavoritesContext";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>{children}</FavoritesProvider>
    </AuthProvider>
  );
}

function CurrentPath() {
  return <span data-testid="path">{useLocation().pathname}</span>;
}

/** Renders with the real auth and favorites providers, and exposes the current path. */
export function renderApp(ui: ReactElement, { route = "/" }: { route?: string | Partial<Location> } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Providers>{ui}</Providers>
      <CurrentPath />
    </MemoryRouter>,
  );
}
