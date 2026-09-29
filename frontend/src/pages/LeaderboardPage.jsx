import { useEffect, useState } from "react";
import { getLeaderboard } from "../services/gameService";
import Loader from "../components/Loader";
import useAuth from "../hooks/useAuth";

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getLeaderboard()
      .then(setRows)
      .catch((err) => setError(err.response?.data?.message || "Failed to load leaderboard"));
  }, []);

  if (error) return <p className="text-center text-red-500 mt-10">{error}</p>;
  if (!rows) return <Loader label="Loading leaderboard..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">🏆 Global Leaderboard</h1>

      <div className="card !p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500">
            <tr>
              <th className="py-3 px-4 text-left">Rank</th>
              <th className="py-3 px-4 text-left">Username</th>
              <th className="py-3 px-4 text-right">Total Score</th>
              <th className="py-3 px-4 text-right">Games</th>
              <th className="py-3 px-4 text-right">Wins</th>
              <th className="py-3 px-4 text-right">Win %</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.rank}
                className={`border-t border-gray-100 dark:border-gray-800/60 ${
                  r.username === user?.username ? "bg-brand-50 dark:bg-brand-900/20" : ""
                }`}
              >
                <td className="py-3 px-4 font-semibold">
                  {r.rank === 1 ? "🥇" : r.rank === 2 ? "🥈" : r.rank === 3 ? "🥉" : r.rank}
                </td>
                <td className="py-3 px-4">{r.username}</td>
                <td className="py-3 px-4 text-right font-semibold text-brand-600 dark:text-brand-400">
                  {r.totalScore}
                </td>
                <td className="py-3 px-4 text-right">{r.gamesPlayed}</td>
                <td className="py-3 px-4 text-right">{r.wins}</td>
                <td className="py-3 px-4 text-right">{r.winPercentage}%</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400">
                  No games played yet. Be the first!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
