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

  if (error) return <p className="text-center text-[var(--negative)] mt-12 text-sm">{error}</p>;
  if (!rows) return <Loader label="Loading leaderboard" />;

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-6 animate-fade-rise">
      <div>
        <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--text-primary)]">
          Leaderboard
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Top players by cumulative match score</p>
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--text-muted)] bg-[var(--bg-raised)] border-b border-[var(--border-hairline)]">
                <th className="py-3 px-4 font-medium w-16">Rank</th>
                <th className="py-3 px-4 font-medium">Player</th>
                <th className="py-3 px-4 font-medium text-right">Total score</th>
                <th className="py-3 px-4 font-medium text-right">Games</th>
                <th className="py-3 px-4 font-medium text-right">Wins</th>
                <th className="py-3 px-4 font-medium text-right">Win %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {rows.map((r) => {
                const isSelf = r.username === user?.username;
                return (
                  <tr
                    key={r.rank}
                    className={isSelf ? "bg-[var(--accent-surface)]" : ""}
                  >
                    <td className="py-3 px-4 font-mono text-xs font-medium num-tabular text-[var(--text-muted)]">
                      {String(r.rank).padStart(2, "0")}
                    </td>
                    <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                      {r.username}
                      {isSelf && (
                        <span className="ml-2 font-mono text-xs text-[var(--accent-ink)]">you</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium num-tabular text-[var(--accent-ink)]">
                      {r.totalScore}
                    </td>
                    <td className="py-3 px-4 text-right font-mono num-tabular text-[var(--text-secondary)]">
                      {r.gamesPlayed}
                    </td>
                    <td className="py-3 px-4 text-right font-mono num-tabular text-[var(--text-secondary)]">
                      {r.wins}
                    </td>
                    <td className="py-3 px-4 text-right font-mono num-tabular text-[var(--text-secondary)]">
                      {r.winPercentage}%
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[var(--text-muted)]">
                    No completed matches yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
