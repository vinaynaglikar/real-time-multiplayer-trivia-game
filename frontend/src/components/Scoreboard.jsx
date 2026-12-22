export default function Scoreboard({ players, title = "Live scores" }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">{title}</h3>
        <span className="font-mono text-xs text-[var(--text-muted)] num-tabular">
          {players.length} {players.length === 1 ? "player" : "players"}
        </span>
      </div>
      {players.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">No players in room</p>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {players.map((p, i) => (
            <li key={p.username + i} className="flex items-center justify-between py-2.5 text-sm">
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-6 font-mono text-xs text-[var(--text-muted)] num-tabular">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-medium text-[var(--text-primary)] truncate">{p.username}</span>
              </span>
              <span
                className={`font-mono text-sm font-medium num-tabular ${
                  i === 0 ? "text-[var(--accent-ink)]" : "text-[var(--text-secondary)]"
                }`}
              >
                {p.score} pts
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
