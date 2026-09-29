import { useEffect, useState } from "react";
import { getMyMatchHistory } from "../services/gameService";
import Loader from "../components/Loader";
import useAuth from "../hooks/useAuth";

export default function MatchHistoryPage() {
  const { user } = useAuth();
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyMatchHistory()
      .then(setMatches)
      .catch((err) => setError(err.response?.data?.message || "Failed to load match history"));
  }, []);

  if (error) return <p className="text-center text-red-500 mt-10">{error}</p>;
  if (!matches) return <Loader label="Loading match history..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Match History</h1>

      {matches.length === 0 ? (
        <p className="text-gray-400">You haven't played any games yet.</p>
      ) : (
        <div className="space-y-4">
          {matches.map((m) => {
            const mine = m.players.find((p) => p.username === user?.username);
            const won = m.winnerUsername === user?.username;
            return (
              <div key={m._id} className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    {m.categoryName} <span className="text-gray-400 font-normal capitalize">· {m.difficulty}</span>
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(m.playedAt).toLocaleString()} · Room {m.roomCode} · {m.players.length} players
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold text-brand-600 dark:text-brand-400">{mine?.score ?? "-"} pts</p>
                    <p className="text-xs text-gray-400">
                      {mine?.correctAnswers ?? 0} correct / {mine?.wrongAnswers ?? 0} wrong
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                      won
                        ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                        : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    {won ? "WON" : "PLAYED"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
