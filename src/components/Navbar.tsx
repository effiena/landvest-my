"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const token = document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="));

    setIsLoggedIn(!!token);
  }, []);

  const handleLogout = () => {
    document.cookie = "token=; path=/; max-age=0";
    window.location.href = "/";
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="propvest-overlay-nav">
      <Link
        href="/"
        onClick={closeMenu}
        className="propvest-logo"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "12px 22px",
          background: "rgba(12, 29, 55, 0.48)",
          color: "#FFFFFF",
          border: "1px solid rgba(214, 183, 121, 0.85)",
          borderRadius: "12px",
          boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
          textDecoration: "none",
          fontWeight: 900,

            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",}}
      >
        PropVest
      </Link>

      <button
        className="propvest-navbar-menu"
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-label="Toggle navigation menu"
        aria-expanded={menuOpen}
      >
        {menuOpen ? "✕" : "☰"}
      </button>

      <div className={`propvest-navbar-links ${menuOpen ? "propvest-mobile-nav" : ""}`}>
        <ThemeToggle />
        <Link
          href="/admin"
          onClick={closeMenu}
          className="propvest-dashboard"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "9px 14px",
            minHeight: "42px",
            boxSizing: "border-box",
            background: "rgba(20, 90, 67, 0.48)",
            color: "#FFFFFF",
            border: "1px solid rgba(190, 225, 205, 0.65)",
            borderRadius: "10px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
            textDecoration: "none",
            fontWeight: 800,

            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",}}
        >
          Dashboard
        </Link>

        <Link
          href="/membership"
          onClick={closeMenu}
          className="propvest-member"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "9px 14px",
            minHeight: "42px",
            boxSizing: "border-box",
            background: "rgba(214, 183, 121, 0.48)",
            color: "#FFFFFF",
            border: "1px solid rgba(255, 239, 205, 0.85)",
            borderRadius: "10px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
            textDecoration: "none",
            fontWeight: 800,

            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",}}
        >
          ⭐ Be a PropVest Member
        </Link>

        {!isLoggedIn ? (
          <Link
            href="/login"
            onClick={closeMenu}
            className="propvest-login"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "9px 14px",
              minHeight: "42px",
              boxSizing: "border-box",
              background: "rgba(255, 255, 255, 0.32)",
              color: "#FFFFFF",
              border: "1px solid rgba(255, 255, 255, 0.75)",
              borderRadius: "10px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
              textDecoration: "none",
              fontWeight: 800,

            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",}}
          >
            Login
          </Link>
        ) : (
          <button
            onClick={handleLogout}
            className="propvest-login"
            style={{
              padding: "9px 14px",
              minHeight: "42px",
              boxSizing: "border-box",
              background: "rgba(255, 255, 255, 0.32)",
              color: "#FFFFFF",
              border: "1px solid rgba(255, 255, 255, 0.75)",
              borderRadius: "10px",
              boxShadow: "0 8px 24px rgba(0,0,0,0.22)",
              fontWeight: 800,
              cursor: "pointer",

            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",}}
          >
            Logout
          </button>
        )}
      </div>

      <style jsx>{`
        .propvest-overlay-nav {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          box-sizing: border-box;
          z-index: 1000;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 4%;
          gap: 16px;
        }

        .propvest-logo {
          color: #fff;
          font-size: 25px;
          font-weight: 900;
          text-decoration: none;
          padding: 10px 20px;
          border: 2px solid #D6B779;
          border-radius: 10px;
          background: #101D3A;
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0,0,0,.3);
        }

        .propvest-navbar-links {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .propvest-navbar-links a,
        .propvest-navbar-links button {
          padding: 12px 18px;
          min-height: 46px;
          box-sizing: border-box;
          border-radius: 10px;
          font-weight: 800;
          text-decoration: none;
          border: 2px solid #D6B779;
          cursor: pointer;
          white-space: nowrap;
          font-size: 14px;
          min-height: 42px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0,0,0,.22);
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .propvest-dashboard {
          background: #145A43;
          color: #fff;
        }

        .propvest-member {
          background: #D6B779;
          color: #172033;
        }

        .propvest-login {
          background: #F7F5EF;
          color: #101D3A;
        }

        .propvest-navbar-links a:hover,
        .propvest-navbar-links button:hover,
        .propvest-logo:hover {
          transform: translateY(-2px);
          box-shadow: 0 7px 16px rgba(0,0,0,.35);
        }

        .propvest-navbar-menu {
          display: none;
          background: #101D3A;
          color: #fff;
          border: 1px solid #D6B779;
          border-radius: 8px;
          width: 44px;
          height: 44px;
          font-size: 23px;
          cursor: pointer;
        }

        @media (max-width: 768px) {
          .propvest-overlay-nav {
            position: relative;
            top: auto;
            left: auto;
            width: 100%;
            padding: 12px 14px;
            flex-wrap: wrap;
            background: #101D3A;
          }

          .propvest-logo {
            font-size: 20px;
          }

          .propvest-navbar-menu {
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .propvest-navbar-links {
            display: none;
          }

          .propvest-navbar-links.propvest-mobile-nav {
            display: flex;
            position: static;
            flex: 0 0 100%;
            width: 100%;
            flex-direction: column;
            align-items: stretch;
            padding: 14px;
            gap: 10px;
            box-sizing: border-box;
            background: #101D3A;
            border: 1px solid #D6B779;
            border-radius: 12px;
            box-shadow: 0 12px 30px rgba(0,0,0,.3);
          }

          .propvest-navbar-links a,
          .propvest-navbar-links button {
            text-align: center;
            width: 100%;
            box-sizing: border-box;
          }
        }
      `}</style>
    </nav>
  );
}
