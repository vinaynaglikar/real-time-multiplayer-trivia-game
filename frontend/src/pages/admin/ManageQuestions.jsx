import { useEffect, useState } from "react";
import { getCategories } from "../../services/gameService";
import { getQuestions, createQuestion, updateQuestion, deleteQuestion } from "../../services/adminService";
import Loader from "../../components/Loader";

const emptyForm = { category: "", text: "", options: ["", "", "", ""], correctAnswerIndex: 0, difficulty: "medium" };

export default function ManageQuestions() {
  const [questions, setQuestions] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const load = () => {
    getQuestions(filterCategory ? { category: filterCategory } : {})
      .then(setQuestions)
      .catch(() => setError("Failed to load questions"));
  };

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCategory]);

  const handleOptionChange = (i, value) => {
    const options = [...form.options];
    options[i] = value;
    setForm({ ...form, options });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const payload = { ...form, options: form.options.filter((o) => o.trim() !== "") };
    if (payload.options.length < 2) return setError("Provide at least 2 non-empty options");

    try {
      if (editingId) {
        await updateQuestion(editingId, payload);
      } else {
        await createQuestion(payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save question");
    }
  };

  const handleEdit = (q) => {
    setEditingId(q._id);
    setForm({
      category: q.category?._id || q.category,
      text: q.text,
      options: [...q.options, ...Array(4 - q.options.length).fill("")].slice(0, Math.max(4, q.options.length)),
      correctAnswerIndex: q.correctAnswerIndex,
      difficulty: q.difficulty,
    });
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this question?")) return;
    try {
      await deleteQuestion(id);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete question");
    }
  };

  if (!questions) return <Loader label="Loading questions..." />;

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="card h-fit">
        <h3 className="font-semibold mb-4">{editingId ? "Edit Question" : "New Question"}</h3>
        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <select
            required
            className="input-field"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <textarea
            required
            placeholder="Question text"
            className="input-field"
            rows={2}
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
          />

          <div className="space-y-2">
            {form.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correctAnswer"
                  checked={form.correctAnswerIndex === i}
                  onChange={() => setForm({ ...form, correctAnswerIndex: i })}
                />
                <input
                  className="input-field"
                  placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  value={opt}
                  onChange={(e) => handleOptionChange(i, e.target.value)}
                />
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400">Select the radio button next to the correct answer.</p>

          <select
            className="input-field"
            value={form.difficulty}
            onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1">
              {editingId ? "Update" : "Create"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800/60">
          <select className="input-field" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="max-h-[600px] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800/60">
          {questions.map((q) => (
            <div key={q._id} className="p-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-medium text-sm">{q.text}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {q.category?.name} · <span className="capitalize">{q.difficulty}</span> · {q.points} pts
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleEdit(q)} className="text-brand-600 dark:text-brand-400 text-xs font-medium">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(q._id)} className="text-red-500 text-xs font-medium">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          {questions.length === 0 && <p className="p-6 text-sm text-gray-400 text-center">No questions found.</p>}
        </div>
      </div>
    </div>
  );
}
