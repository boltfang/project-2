import { Box } from "@mui/material";
import { Outlet } from "react-router";
import Navbar from "../components/NavBar";

interface MainLayoutProps {
  mode: "light" | "dark";
  onToggleTheme: () => void;
}

/** Keeps the navbar around the routed page content. */
export default function MainLayout({ mode, onToggleTheme }: MainLayoutProps) {
  return (
    <>
      <Navbar mode={mode} onToggleTheme={onToggleTheme} />
      <Box component="div" sx={{ flex: 1 }}>
        <Outlet />
      </Box>
    </>
  );
}
