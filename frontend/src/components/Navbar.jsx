import { Link, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Sun, Moon, Menu, X, LogOut } from "lucide-react";
import useAuth from "../hooks/useAuth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm transition-colors duration-150 ease-snappy ${
      isActive
        ? "text-[var(--text-primary)] font-medium"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
    }`;

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-card)]">
      <div className="max-w-6xl mx-auto px-6 h-full flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 text-[var(--text-primary)] font-semibold text-base tracking-tight">
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="2" width="7" height="7" rx="1.5" fill="var(--accent)" />
            <rect x="11" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
            <rect x="2" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
            <rect x="11" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span>TriviaClash</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {user && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/leaderboard" className={navLinkClass}>
                Leaderboard
              </NavLink>
              <NavLink to="/history" className={navLinkClass}>
                History
              </NavLink>
              {user.role === "admin" && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
              <NavLink to="/profile" className={navLinkClass}>
                {user.username}
              </NavLink>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 ease-snappy"
            aria-label="Toggle color theme"
          >
            {dark ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
          </button>

          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <button type="button" onClick={handleLogout} className="btn-secondary h-9 px-3">
                <LogOut size={15} strokeWidth={1.5} />
                <span>Log out</span>
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 h-9 inline-flex items-center text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 ease-snappy"
                >
                  Log in
                </Link>
                <Link to="/register" className="btn-primary h-9 px-3.5">
                  Sign up
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] text-[var(--text-secondary)]"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={16} strokeWidth={1.5} /> : <Menu size={16} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-b border-[var(--border-hairline)] bg-[var(--bg-card)] px-6 py-4 space-y-3">
          {user ? (
            <>
              <div className="flex flex-col gap-2">
                <NavLink to="/dashboard" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/leaderboard" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                  Leaderboard
                </NavLink>
                <NavLink to="/history" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                  History
                </NavLink>
                {user.role === "admin" && (
                  <NavLink to="/admin" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                    Admin
                  </NavLink>
                )}
                <NavLink to="/profile" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                  {user.username}
                </NavLink>
              </div>
              <button type="button" onClick={handleLogout} className="btn-secondary w-full h-9">
                Log out
              </button>
            </>
          ) : (
            <div className="flex gap-2">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary flex-1 h-9">
                Log in
              </Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary flex-1 h-9">
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
