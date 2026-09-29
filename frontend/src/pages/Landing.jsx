import { Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="max-w-4xl mx-auto px-4 py-20 text-center">
      <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-gray-100 mb-4">
        Real-time multiplayer trivia, <span className="text-brand-600 dark:text-brand-400">reimagined.</span>
      </h1>
      <p className="text-lg text-gray-500 dark:text-gray-400 mb-8 max-w-2xl mx-auto">
        Create a room, pick a category and difficulty, and race friends against a synced countdown
        timer. Track your stats, climb the global leaderboard, and review your match history.
      </p>

      <div className="flex justify-center gap-4">
        {user ? (
          <Link to="/dashboard" className="btn-primary">
            Go to Dashboard
          </Link>
        ) : (
          <>
            <Link to="/register" className="btn-primary">
              Get Started
            </Link>
            <Link to="/login" className="btn-secondary">
              Login
            </Link>
          </>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-6 mt-16 text-left">
        <div className="card">
          <div className="text-3xl mb-2">⚡</div>
          <h3 className="font-semibold mb-1">Synced timers</h3>
          <p className="text-sm text-gray-500">Server-authoritative countdowns keep every player perfectly in sync.</p>
        </div>
        <div className="card">
          <div className="text-3xl mb-2">🏆</div>
          <h3 className="font-semibold mb-1">Global leaderboard</h3>
          <p className="text-sm text-gray-500">Persistent scores, win rates, and match history stored in MongoDB.</p>
        </div>
        <div className="card">
          <div className="text-3xl mb-2">🛠️</div>
          <h3 className="font-semibold mb-1">Admin dashboard</h3>
          <p className="text-sm text-gray-500">Manage categories, questions, users, and view platform analytics.</p>
        </div>
      </div>
    </div>
  );
}
