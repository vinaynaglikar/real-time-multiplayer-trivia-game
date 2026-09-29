export default function Scoreboard({ players, title = "Live Scores" }) {
  return (
    <div className="card">
      <h3 className="font-semibold mb-4 text-gray-900 dark:text-gray-100">{title}</h3>
      <ul className="space-y-2">
        {players.map((p, i) => (
          <li
            key={p.username + i}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60"
          >
            <span className="flex items-center gap-2">
              <span className="w-6 text-sm font-bold text-gray-400">{i + 1}</span>
              <span className="font-medium">{p.username}</span>
            </span>
            <span className="font-semibold text-brand-600 dark:text-brand-400">{p.score} pts</span>
          </li>
        ))}
        {players.length === 0 && <p className="text-sm text-gray-400">No players yet.</p>}
      </ul>
    </div>
  );
}
