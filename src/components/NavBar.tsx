import { NavLink } from "react-router";
import { useState } from "react";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import { Button, IconButton } from "@mui/material";
import { useAuth } from "../auth/useAuth";

interface NavbarProps {
  mode: "light" | "dark";
  onToggleTheme: () => void;
}

export default function Navbar({ mode, onToggleTheme }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, isLoading, user, logout } = useAuth();

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <NavLink to="/" className="navbar-logo" onClick={closeMenu}>
        <MenuBookOutlinedIcon aria-hidden="true" />
        <span className="brand-book">Book</span>
        <span className="brand-rank">Rank</span>
      </NavLink>

      <nav
        id="primary-navigation"
        className={`nav-links ${menuOpen ? "open" : ""}`}
        aria-label="Main navigation"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) => (isActive ? "active" : "")}
          onClick={closeMenu}
        >
          Home
        </NavLink>

        <NavLink
          to="/rankings"
          className={({ isActive }) => (isActive ? "active" : "")}
          onClick={closeMenu}
        >
          Rankings
        </NavLink>

        <NavLink
          to="/explore"
          className={({ isActive }) => (isActive ? "active" : "")}
          onClick={closeMenu}
        >
          Explore
        </NavLink>

        {!isLoading &&
          (isAuthenticated ? (
            <div className="nav-account">
              <span>{user?.name}</span>
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  logout();
                  closeMenu();
                }}
              >
                Log out
              </Button>
            </div>
          ) : (
            <NavLink
              to="/login"
              className={({ isActive }) => (isActive ? "active" : "")}
              onClick={closeMenu}
            >
              Login
            </NavLink>
          ))}
      </nav>

      <div className="nav-actions">
        <IconButton
          color="inherit"
          aria-label={`Switch to ${mode === "light" ? "dark" : "light"} mode`}
          onClick={onToggleTheme}
        >
          {mode === "light" ? (
            <DarkModeOutlinedIcon />
          ) : (
            <LightModeOutlinedIcon />
          )}
        </IconButton>
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          ☰
        </button>
      </div>
    </header>
  );
}