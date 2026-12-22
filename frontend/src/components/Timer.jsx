import { useEffect, useState } from "react";

// Renders a countdown ring based on a server-provided `endsAt` epoch ms
// timestamp, so every player's clock stays in sync regardless of local
// network latency.
export default function Timer({ endsAt, timeLimit }) {
  const [remaining, setRemaining] = useState(Math.max(0, endsAt - Date.now()));

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(Math.max(0, endsAt - Date.now()));
    }, 100);
    return () => clearInterval(interval);
  }, [endsAt]);

  const seconds = Math.ceil(remaining / 1000);
  const percent = Math.max(0, Math.min(100, (remaining / (timeLimit * 1000)) * 100));
  const isUrgent = seconds <= 5;
  const radius = 22;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex items-center gap-3">
      <div className="relative w-12 h-12">
        <svg className="w-12 h-12 -rotate-90" viewBox="0 0 52 52">
          <circle
            cx="26"
            cy="26"
            r={radius}
            strokeWidth="3.5"
            stroke="var(--border-strong)"
            fill="none"
          />
          <circle
            cx="26"
            cy="26"
            r={radius}
            strokeWidth="3.5"
            fill="none"
            strokeLinecap="round"
            stroke={isUrgent ? "var(--negative)" : "var(--accent)"}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - percent / 100)}
            style={{ transition: "stroke-dashoffset 100ms linear" }}
          />
        </svg>
        <span
          className={`absolute inset-0 flex items-center justify-center font-mono text-sm font-medium num-tabular ${
            isUrgent ? "text-[var(--negative)]" : "text-[var(--text-primary)]"
          }`}
        >
          {seconds}
        </span>
      </div>
      <span className="text-xs text-[var(--text-muted)]">sec left</span>
    </div>
  );
}
