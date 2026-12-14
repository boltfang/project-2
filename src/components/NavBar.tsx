import { NavLink } from "react-router";
import { useState } from "react";
import { Button } from "@mui/material";
import { useAuth } from "../auth/useAuth";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, isLoading, user, logout } = useAuth();

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <NavLink to="/" className="navbar-logo" onClick={closeMenu}>
        BookRank
      </NavLink>

      <button
        className="menu-toggle"
        onClick={() => setMenuOpen((isOpen) => !isOpen)}
        aria-label="Toggle navigation menu"
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
      >
        ☰
      </button>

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
    </header>
  );
}