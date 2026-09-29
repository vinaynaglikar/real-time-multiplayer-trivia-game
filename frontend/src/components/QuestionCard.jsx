const DIFFICULTY_STYLES = {
  easy: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  medium: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  hard: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export default function QuestionCard({ question, selectedIndex, revealIndex, onSelect, disabled }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">
          Question {question.index + 1} / {question.totalQuestions}
        </span>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${DIFFICULTY_STYLES[question.difficulty] || ""}`}>
          {question.difficulty} · {question.points} pts
        </span>
      </div>

      <h2 className="text-xl font-semibold mb-6 text-gray-900 dark:text-gray-100">{question.text}</h2>

      <div className="grid sm:grid-cols-2 gap-3">
        {question.options.map((option, i) => {
          let style = "border-gray-300 dark:border-gray-700 hover:border-brand-400";
          if (revealIndex !== null && revealIndex !== undefined) {
            if (i === revealIndex) style = "border-green-500 bg-green-50 dark:bg-green-900/30";
            else if (i === selectedIndex) style = "border-red-500 bg-red-50 dark:bg-red-900/30";
          } else if (i === selectedIndex) {
            style = "border-brand-500 bg-brand-50 dark:bg-brand-900/30";
          }

          return (
            <button
              key={i}
              disabled={disabled}
              onClick={() => onSelect(i)}
              className={`text-left px-4 py-3 rounded-xl border-2 transition-colors disabled:cursor-not-allowed ${style}`}
            >
              <span className="font-medium mr-2 text-gray-400">{String.fromCharCode(65 + i)}.</span>
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
