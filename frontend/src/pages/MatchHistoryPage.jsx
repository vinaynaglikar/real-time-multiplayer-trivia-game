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

  if (error) return <p className="text-center text-[var(--negative)] mt-12 text-sm">{error}</p>;
  if (!matches) return <Loader label="Loading match history" />;

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-6 animate-fade-rise">
      <div>
        <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--text-primary)]">
          Match history
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Completed games and per-round accuracy</p>
      </div>

      {matches.length === 0 ? (
        <div className="card text-sm text-[var(--text-muted)]">You have not played any games yet.</div>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => {
            const mine = m.players.find((p) => p.username === user?.username);
            const won = m.winnerUsername === user?.username;
            return (
              <div
                key={m._id}
                className="card !p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-medium text-sm text-[var(--text-primary)]">{m.categoryName}</span>
                    <span className="text-xs text-[var(--text-muted)] capitalize">· {m.difficulty}</span>
                    <span className="ticket-code">{m.roomCode}</span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] font-mono num-tabular">
                    {new Date(m.playedAt).toLocaleString()} · {m.players.length} players
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6">
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-sm font-medium num-tabular text-[var(--text-primary)]">
                      {mine?.score ?? "-"} pts
                    </p>
                    <p className="font-mono text-xs text-[var(--text-muted)] num-tabular">
                      {mine?.correctAnswers ?? 0} correct · {mine?.wrongAnswers ?? 0} wrong
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        won ? "bg-[var(--positive)]" : "bg-[var(--text-muted)]"
                      }`}
                    />
                    {won ? "Won" : "Played"}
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
