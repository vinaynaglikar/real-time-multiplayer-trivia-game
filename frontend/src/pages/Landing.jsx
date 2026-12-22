import { useState } from "react";
import { Link } from "react-router-dom";
import { Timer, SlidersHorizontal, Trophy, ArrowRight } from "lucide-react";
import useAuth from "../hooks/useAuth";

const PREVIEW_OPTIONS = [
  "Array.prototype.map()",
  "Array.prototype.forEach()",
  "Object.keys()",
  "Promise.all()",
];

export default function Landing() {
  const { user } = useAuth();
  const [previewChoice, setPreviewChoice] = useState(0);

  return (
    <main className="max-w-6xl mx-auto px-6">
      <section className="py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6 animate-fade-rise">
          <p className="font-mono text-xs text-[var(--text-muted)]">
            Synced multiplayer rooms · Topic quiz builder
          </p>
          <h1 className="text-4xl sm:text-5xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text-primary)]">
            Topic-based trivia built for live rooms
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-lg leading-relaxed">
            Arrange quizzes by topic, share a six-character room code, and run every round against one server-synced countdown timer.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {user ? (
              <Link to="/dashboard" className="btn-accent h-11 px-5">
                <span>Open dashboard</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-accent h-11 px-5">
                  <span>Get started</span>
                  <ArrowRight size={16} strokeWidth={1.5} />
                </Link>
                <Link to="/login" className="btn-secondary h-11 px-5">
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 animate-fade-rise">
          <div className="rounded-2xl p-4 bg-[var(--bg-raised)] border border-[var(--border-hairline)]">
            <div className="rounded-xl p-6 bg-[var(--bg-card)] border border-[var(--border-hairline)]">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-[var(--border-hairline)]">
                <div className="flex items-center gap-3">
                  <span className="ticket-code">K7M4P2</span>
                  <span className="text-xs text-[var(--text-secondary)]">JavaScript · Medium</span>
                </div>
                <span className="font-mono text-xs text-[var(--accent-ink)] num-tabular">
                  04 / 10 · 14s
                </span>
              </div>

              <p className="text-base font-medium leading-snug mb-5 text-[var(--text-primary)]">
                Which method returns a new array populated with the results of calling a function on every element?
              </p>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {PREVIEW_OPTIONS.map((opt, idx) => {
                  const isSelected = previewChoice === idx;
                  const isCorrect = idx === 0;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPreviewChoice(idx)}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-center gap-2.5 transition-[border-color,background-color] duration-150 ease-snappy ${
                        isSelected
                          ? isCorrect
                            ? "border-[var(--positive)] bg-[var(--positive-surface)]"
                            : "border-[var(--negative)] bg-[var(--negative-surface)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-page)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <span className="font-mono text-xs w-5 h-5 rounded flex items-center justify-center bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-muted)] shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="truncate">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>12 players connected</span>
                <span className="font-mono num-tabular text-[var(--text-secondary)]">
                  Lead: aria_k · 145 pts
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-20 grid sm:grid-cols-3 gap-6">
        <div className="card">
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-raised)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] mb-4">
            <Timer size={18} strokeWidth={1.5} />
          </div>
          <h3 className="text-base font-medium mb-1.5 text-[var(--text-primary)]">Synced round timers</h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Server-authored deadlines keep every player in the room on the exact same second.
          </p>
        </div>

        <div className="card">
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-raised)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] mb-4">
            <SlidersHorizontal size={18} strokeWidth={1.5} />
          </div>
          <h3 className="text-base font-medium mb-1.5 text-[var(--text-primary)]">Topic quiz arranger</h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Organizers build question banks by topic, pick rounds, and open public or coded lobbies.
          </p>
        </div>

        <div className="card">
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-raised)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-secondary)] mb-4">
            <Trophy size={18} strokeWidth={1.5} />
          </div>
          <h3 className="text-base font-medium mb-1.5 text-[var(--text-primary)]">Persistent standings</h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Every finished match records accuracy, win rate, and cumulative points across sessions.
          </p>
        </div>
      </section>
    </main>
  );
}
