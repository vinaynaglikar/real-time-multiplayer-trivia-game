const DIFFICULTY_DOT = {
  easy: "bg-[var(--positive)]",
  medium: "bg-[var(--accent)]",
  hard: "bg-[var(--negative)]",
};

const pad2 = (n) => String(n).padStart(2, "0");

export default function QuestionCard({ question, selectedIndex, revealIndex, onSelect, disabled }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between gap-4 pb-4 mb-6 border-b border-[var(--border-hairline)]">
        <span className="font-mono text-xs text-[var(--text-muted)] num-tabular">
          {pad2(question.index + 1)} / {pad2(question.totalQuestions)}
        </span>
        <span className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)] num-tabular capitalize">
          <span className={`w-2 h-2 rounded-full ${DIFFICULTY_DOT[question.difficulty] || "bg-[var(--text-muted)]"}`} />
          {question.difficulty} · {question.points} pts
        </span>
      </div>

      <h2 className="text-lg sm:text-xl font-medium leading-snug mb-6 text-[var(--text-primary)]">
        {question.text}
      </h2>

      <div className="grid sm:grid-cols-2 gap-3">
        {question.options.map((option, i) => {
          let stateStyle =
            "border-[var(--border-hairline)] bg-[var(--bg-page)] hover:border-[var(--border-strong)]";
          if (revealIndex !== null && revealIndex !== undefined) {
            if (i === revealIndex) {
              stateStyle = "border-[var(--positive)] bg-[var(--positive-surface)]";
            } else if (i === selectedIndex) {
              stateStyle = "border-[var(--negative)] bg-[var(--negative-surface)]";
            }
          } else if (i === selectedIndex) {
            stateStyle = "border-[var(--accent)] bg-[var(--accent-surface)]";
          }

          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(i)}
              className={`text-left px-4 py-3 rounded-lg border transition-[background-color,border-color,transform] duration-150 ease-snappy active:scale-[0.99] disabled:cursor-not-allowed flex items-start gap-3 ${stateStyle}`}
            >
              <span className="font-mono text-xs font-medium w-6 h-6 shrink-0 rounded flex items-center justify-center bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-secondary)] mt-0.5">
                {String.fromCharCode(65 + i)}
              </span>
              <span className="text-sm leading-relaxed text-[var(--text-primary)]">{option}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
