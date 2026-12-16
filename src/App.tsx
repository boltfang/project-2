import { useEffect, useMemo, useState } from "react";
import { CssBaseline } from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { BrowserRouter, Routes, Route } from "react-router";

import MainLayout from "./layouts/MainLayout";

import { AuthProvider } from "./auth/AuthContext";
import { FavoritesProvider } from "./favorites/FavoritesContext";

import Explore from "./pages/Explore.tsx";
import Favorites from "./pages/Favorites.tsx";
import Login from "./pages/Login.tsx";

function App() {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const theme = useMemo(() => createTheme({ palette: { mode } }), [mode]);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  return (
    <AuthProvider>
      <FavoritesProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Explore />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/favorites" element={<Favorites />} />
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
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
              <Route path="/" element={<Home />} />
              <Route path="/rankings" element={<Rankings />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/login" element={<Login />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </FavoritesProvider>
    </AuthProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
