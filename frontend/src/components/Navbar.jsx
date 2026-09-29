import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import useAuth from "../hooks/useAuth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-brand-600 dark:text-brand-400">
          <span className="text-2xl">🧠</span> TriviaClash
        </Link>

        <div className="flex items-center gap-4 text-sm">
          {user && (
            <>
              <Link to="/dashboard" className="hover:text-brand-600 dark:hover:text-brand-400">
                Dashboard
              </Link>
              <Link to="/leaderboard" className="hover:text-brand-600 dark:hover:text-brand-400">
                Leaderboard
              </Link>
              <Link to="/history" className="hover:text-brand-600 dark:hover:text-brand-400">
                History
              </Link>
              {user.role === "admin" && (
                <Link to="/admin" className="hover:text-brand-600 dark:hover:text-brand-400">
                  Admin
                </Link>
              )}
              <Link to="/profile" className="hover:text-brand-600 dark:hover:text-brand-400">
                {user.username}
              </Link>
            </>
          )}

          <button
            onClick={() => setDark((d) => !d)}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
            aria-label="Toggle dark mode"
          >
            {dark ? "☀️" : "🌙"}
          </button>

          {user ? (
            <button onClick={handleLogout} className="btn-secondary !px-3 !py-1.5">
              Logout
            </button>
          ) : (
            <>
              <Link to="/login" className="btn-secondary !px-3 !py-1.5">
                Login
              </Link>
              <Link to="/register" className="btn-primary !px-3 !py-1.5">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
