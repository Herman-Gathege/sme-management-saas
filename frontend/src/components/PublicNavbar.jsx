import { useState, useEffect, useCallback } from "react";
import { NavLink } from "react-router-dom";

export default function PublicNavbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  const navLinks = [
    { path: "/", label: "Home" },
    { path: "/login", label: "Sign In" },
    { path: "/register", label: "Get Started" },
  ];

  return (
    <header
      className={`public-navbar ${isScrolled ? "scrolled" : ""}`}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="page-container public-navbar-inner">
        <NavLink
          to="/"
          className="public-navbar-brand"
          aria-label="Azani SmartDuka - Home"
        >
          <img
            src="/assets/azani-logo 1.png"
            alt=""
            className="public-navbar-logo"
          />
          <span className="public-navbar-name">Azani SmartDuka</span>
        </NavLink>

        <nav className="public-navbar-nav" aria-label="Primary">
          <ul className="public-navbar-list">
            {navLinks.map((link) => (
              <li key={link.path}>
                <NavLink
                  to={link.path}
                  className={({ isActive }) =>
                    `public-navbar-link ${isActive ? "active" : ""}`
                  }
                  onClick={closeMenu}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="public-navbar-actions">
          <NavLink
            to="/login"
            className="public-navbar-link public-navbar-link--ghost hidden-on-mobile"
            onClick={closeMenu}
          >
            Sign In
          </NavLink>
          <NavLink
            to="/register"
            className="btn btn-primary hidden-on-mobile"
            onClick={closeMenu}
          >
            Get Started
          </NavLink>

          <button
            className="public-navbar-toggle"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-expanded={isMenuOpen}
            aria-controls="public-navbar-menu"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          >
            <span className="public-navbar-toggle-bar" />
            <span className="public-navbar-toggle-bar" />
            <span className="public-navbar-toggle-bar" />
          </button>
        </div>
      </div>

      <div
        id="public-navbar-menu"
        className={`public-navbar-mobile-menu ${isMenuOpen ? "open" : ""}`}
        role="navigation"
        aria-label="Mobile menu"
      >
        <nav className="public-navbar-mobile-nav">
          <ul className="public-navbar-mobile-list">
            {navLinks.map((link) => (
              <li key={link.path}>
                <NavLink
                  to={link.path}
                  className={({ isActive }) =>
                    `public-navbar-mobile-link ${isActive ? "active" : ""}`
                  }
                  onClick={closeMenu}
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}