import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyDashboard } from "../services/gameService";
import Loader from "../components/Loader";

const StatCard = ({ label, value }) => (
  <div className="card !p-4 text-center">
    <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{value}</p>
    <p className="text-xs text-gray-500 mt-1">{label}</p>
  </div>
);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyDashboard()
      .then(setData)
      .catch((err) => setError(err.response?.data?.message || "Failed to load dashboard"));
  }, []);

  if (error) return <p className="text-center text-red-500 mt-10">{error}</p>;
  if (!data) return <Loader label="Loading your dashboard..." />;

  const { stats, recentMatches, username } = data;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-1 text-gray-900 dark:text-gray-100">Welcome back, {username} 👋</h1>
      <p className="text-gray-500 mb-8">Here's how you've been doing.</p>

      <div className="flex flex-wrap gap-4 mb-8">
        <Link to="/create-room" className="btn-primary">
          + Host a Game
        </Link>
        <Link to="/join-room" className="btn-secondary">
          Join with Room Code
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        <StatCard label="Total Games" value={stats.totalGames} />
        <StatCard label="Wins" value={stats.wins} />
        <StatCard label="Losses" value={stats.losses} />
        <StatCard label="Win %" value={`${stats.winPercentage}%`} />
        <StatCard label="Average Score" value={stats.averageScore} />
        <StatCard label="Highest Score" value={stats.highestScore} />
        <StatCard label="Accuracy" value={`${stats.accuracy}%`} />
        <StatCard label="Total Score" value={stats.totalScore} />
      </div>

      <div className="card">
        <h2 className="font-semibold mb-4">Recent Matches</h2>
        {recentMatches.length === 0 ? (
          <p className="text-sm text-gray-400">No matches played yet. Host or join a game to get started!</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-200 dark:border-gray-800">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">Difficulty</th>
                  <th className="py-2 pr-4">Your Score</th>
                  <th className="py-2 pr-4">Winner</th>
                </tr>
              </thead>
              <tbody>
                {recentMatches.map((m) => {
                  const mine = m.players.find((p) => p.username === username);
                  return (
                    <tr key={m._id} className="border-b border-gray-100 dark:border-gray-800/60">
                      <td className="py-2 pr-4">{new Date(m.playedAt).toLocaleDateString()}</td>
                      <td className="py-2 pr-4">{m.categoryName}</td>
                      <td className="py-2 pr-4 capitalize">{m.difficulty}</td>
                      <td className="py-2 pr-4">{mine?.score ?? "-"}</td>
                      <td className="py-2 pr-4">{m.winnerUsername}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
