import { useEffect, useMemo, useState } from "react";
import { CssBaseline } from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { BrowserRouter, Routes, Route } from "react-router";

import MainLayout from "./layouts/MainLayout";
import { AuthProvider } from "./auth/AuthContext";
import { FavoritesProvider } from "./favorites/FavoritesContext";
import BookDetailsPage from "./pages/BookDetails";
import Explore from "./pages/Explore";
import Favorites from "./pages/Favorites";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

/** Composes the app-wide theme, auth/favorites providers, and routed pages. */
function App() {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const theme = useMemo(() => createTheme({ palette: { mode } }), [mode]);

  // Keep the CSS custom-property theme in sync with MUI's current palette mode.
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <FavoritesProvider>
          <BrowserRouter>
            <Routes>
              <Route
                element={
                  <MainLayout
                    mode={mode}
                    onToggleTheme={() =>
                      setMode((current) =>
                        current === "light" ? "dark" : "light",
                      )
                    }
                  />
                }
              >
                <Route path="/" element={<Explore />} />
                <Route path="/explore" element={<Explore />} />
                <Route path="/books/:slug" element={<BookDetailsPage />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/login" element={<Login />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </FavoritesProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
