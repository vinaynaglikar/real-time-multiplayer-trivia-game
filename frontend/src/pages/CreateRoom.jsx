import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSocket from "../hooks/useSocket";
import { getCategories } from "../services/gameService";
import Loader from "../components/Loader";

export default function CreateRoom() {
  const { socket, connected } = useSocket();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: "",
    topics: [],
    difficulty: "mixed",
    questionCount: 10,
    timeLimit: 20,
  });
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setError("Failed to load topics"));
  }, []);

  const toggleTopic = (id) => {
    setForm((prev) => ({
      ...prev,
      topics: prev.topics.includes(id)
        ? prev.topics.filter((t) => t !== id)
        : [...prev.topics, id],
    }));
  };

  const handleCreate = (e) => {
    e.preventDefault();
    if (!socket) return setError("Connecting to server, try again in a moment");
    setCreating(true);
    setError("");

    socket.emit(
      "room:create",
      {
        title: form.title,
        topics: form.topics,
        difficulty: form.difficulty,
        questionCount: Number(form.questionCount),
        timeLimit: Number(form.timeLimit),
      },
      (res) => {
        setCreating(false);
        if (res?.error) return setError(res.error);
        navigate(`/room/${res.roomCode}`, { state: { isHost: true } });
      }
    );
  };

  if (!connected) return <Loader label="Connecting to game server" />;

  return (
    <div className="max-w-xl mx-auto px-6 py-10 animate-fade-rise">
      <div className="card">
        <h1 className="text-2xl font-medium tracking-tight mb-1 text-[var(--text-primary)]">Host a game</h1>
        <p className="text-sm text-[var(--text-secondary)] mb-6">
          Pick one or more topics, set the round timer, and share the room code.
        </p>

        {error && (
          <div className="mb-4 text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-3 py-2.5 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-5">
          <div>
            <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">
              Room title <span className="text-[var(--text-muted)] font-normal">(optional)</span>
            </label>
            <input
              className="input-field"
              placeholder="Friday sprint"
              maxLength={80}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-[var(--text-primary)]">Topics</label>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, topics: [] }))}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {form.topics.length === 0 ? "All topics selected" : "Clear selection"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const selected = form.topics.includes(c._id);
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => toggleTopic(c._id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 ease-snappy ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-surface)] text-[var(--accent-ink)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {c.name}
                    {typeof c.questionCount === "number" && (
                      <span className="ml-1.5 font-mono text-[11px] opacity-70 num-tabular">
                        {c.questionCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Difficulty</label>
            <select
              className="input-field"
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
            >
              <option value="mixed">Mixed</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Questions</label>
              <input
                type="number"
                min={3}
                max={25}
                className="input-field font-mono num-tabular"
                value={form.questionCount}
                onChange={(e) => setForm({ ...form, questionCount: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Timer (seconds)</label>
              <input
                type="number"
                min={15}
                max={30}
                className="input-field font-mono num-tabular"
                value={form.timeLimit}
                onChange={(e) => setForm({ ...form, timeLimit: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" disabled={creating} className="btn-accent w-full">
            {creating ? "Creating room" : "Create room"}
          </button>
        </form>
      </div>
    </div>
  );
}
