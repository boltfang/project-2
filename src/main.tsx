import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CssBaseline } from "@mui/material";
import FilterSidebar from "./components/FilterSection";

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <CssBaseline />
    <div style={{ padding: 24 }}>
      <FilterSidebar onChange={(filters) => console.log(filters)} />
    </div>
  </StrictMode>
);