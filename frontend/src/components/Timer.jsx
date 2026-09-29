import { useEffect, useState } from "react";

// Renders a countdown ring based on a server-provided `endsAt` epoch ms
// timestamp, so every player's clock stays in sync regardless of local
// network latency (each client just re-derives "time remaining" locally).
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

  return (
    <div className="flex items-center gap-3">
      <div className="relative w-14 h-14">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="24" strokeWidth="5" className="stroke-gray-200 dark:stroke-gray-700" fill="none" />
          <circle
            cx="28"
            cy="28"
            r="24"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
            className={isUrgent ? "stroke-red-500" : "stroke-brand-500"}
            strokeDasharray={2 * Math.PI * 24}
            strokeDashoffset={2 * Math.PI * 24 * (1 - percent / 100)}
            style={{ transition: "stroke-dashoffset 0.1s linear" }}
          />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center font-bold ${isUrgent ? "text-red-500" : "text-gray-800 dark:text-gray-100"}`}>
          {seconds}
        </span>
      </div>
      <span className="text-sm text-gray-500 dark:text-gray-400">seconds left</span>
    </div>
  );
}
