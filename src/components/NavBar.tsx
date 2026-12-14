import { NavLink } from "react-router-dom";
import { useState } from "react";

function Navbar(){
    const [menuOpen, setMenuOpen] = useState(false);
    const closeMenu = () => {
        setMenuOpen(false);
    };

     return (
        <nav className="navbar">
        <NavLink to="/" className="navbar-logo" onClick={closeMenu}>
            BookRank
        </NavLink>

        <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
        >
            ☰
        </button>

            <div className={`nav-links ${menuOpen ? "open" : ""}`}>
                <NavLink
                to="/"
                end
                className={({ isActive }) => isActive ? "active" : ""}
                onClick={closeMenu}
                >
                Home
                </NavLink>

                <NavLink
                to="/rankings"
                className={({ isActive }) => isActive ? "active" : ""}
                onClick={closeMenu}
                >
                Rankings
                </NavLink>

                <NavLink
                to="/explore"
                className={({ isActive }) => isActive ? "active" : ""}
                onClick={closeMenu}
                >
                Explore
                </NavLink>
            </div>
        </nav>
  );
}