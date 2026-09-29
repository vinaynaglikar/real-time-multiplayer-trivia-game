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
    categoryId: "",
    difficulty: "mixed",
    questionCount: 10,
    timeLimit: 20,
  });
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setError("Failed to load categories"));
  }, []);

  const handleCreate = (e) => {
    e.preventDefault();
    if (!socket) return setError("Connecting to server, try again in a moment.");
    setCreating(true);
    setError("");

    socket.emit(
      "room:create",
      {
        categoryId: form.categoryId || null,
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

  if (!connected) return <Loader label="Connecting to game server..." />;

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="card">
        <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Host a Game</h1>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-300 px-3 py-2 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Category</label>
            <select
              className="input-field"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">Any / Mixed Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Difficulty</label>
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
              <label className="text-sm font-medium block mb-1">Number of Questions</label>
              <input
                type="number"
                min={3}
                max={25}
                className="input-field"
                value={form.questionCount}
                onChange={(e) => setForm({ ...form, questionCount: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Timer (seconds)</label>
              <input
                type="number"
                min={15}
                max={30}
                className="input-field"
                value={form.timeLimit}
                onChange={(e) => setForm({ ...form, timeLimit: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" disabled={creating} className="btn-primary w-full">
            {creating ? "Creating room..." : "Create Room"}
          </button>
        </form>
      </div>
    </div>
  );
}
