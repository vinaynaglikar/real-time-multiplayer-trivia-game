import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Pencil, Trash2, Check, X } from "lucide-react";
import { getCategories } from "../../services/gameService";
import {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  createCategory,
} from "../../services/adminService";
import Loader from "../../components/Loader";

const makeEmptyForm = (category = "", difficulty = "medium") => ({
  category,
  text: "",
  options: ["", "", "", ""],
  correctAnswerIndex: 0,
  difficulty,
});

const DIFFICULTY_DOT = {
  easy: "bg-[var(--positive)]",
  medium: "bg-[var(--accent)]",
  hard: "bg-[var(--negative)]",
};

export default function ManageQuestions() {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "";

  const [questions, setQuestions] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(() => makeEmptyForm(initialCategory));
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [savedBanner, setSavedBanner] = useState("");

  const [filterCategory, setFilterCategory] = useState(initialCategory);
  const [filterDifficulty, setFilterDifficulty] = useState("");
  const [searchText, setSearchText] = useState("");

  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [creatingTopic, setCreatingTopic] = useState(false);

  const loadQuestions = () => {
    const params = {};
    if (filterCategory) params.category = filterCategory;
    if (filterDifficulty) params.difficulty = filterDifficulty;
    if (searchText.trim()) params.search = searchText.trim();

    getQuestions(params)
      .then(setQuestions)
      .catch(() => setError("Failed to load questions"));
  };

  const loadCategories = () => getCategories().then(setCategories).catch(() => {});

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCategory, filterDifficulty, searchText]);

  const handleOptionChange = (i, value) => {
    const options = [...form.options];
    options[i] = value;
    setForm({ ...form, options });
  };

  const addOptionSlot = () => {
    if (form.options.length >= 6) return;
    setForm({ ...form, options: [...form.options, ""] });
  };

  const removeOptionSlot = (idx) => {
    if (form.options.length <= 2) return;
    const nextOptions = form.options.filter((_, i) => i !== idx);
    let nextCorrect = form.correctAnswerIndex;
    if (nextCorrect === idx) nextCorrect = 0;
    else if (nextCorrect > idx) nextCorrect -= 1;
    setForm({ ...form, options: nextOptions, correctAnswerIndex: nextCorrect });
  };

  const handleCreateInlineTopic = async (e) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    setCreatingTopic(true);
    setError("");
    try {
      const created = await createCategory({ name: newTopicName.trim(), description: "" });
      await loadCategories();
      setForm((prev) => ({ ...prev, category: created._id }));
      setNewTopicName("");
      setShowNewTopic(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create topic");
    } finally {
      setCreatingTopic(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSavedBanner("");
    const nonEmpty = form.options.map((o) => o.trim()).filter(Boolean);
    if (nonEmpty.length < 2) return setError("Provide at least 2 non-empty options");
    if (!form.options[form.correctAnswerIndex]?.trim()) {
      return setError("The selected correct answer option cannot be empty");
    }

    // Re-index correctAnswerIndex against non-empty filtered options
    let mappedCorrect = 0;
    let seen = 0;
    form.options.forEach((opt, i) => {
      if (opt.trim()) {
        if (i === form.correctAnswerIndex) mappedCorrect = seen;
        seen += 1;
      }
    });

    const payload = {
      category: form.category,
      text: form.text.trim(),
      options: nonEmpty,
      correctAnswerIndex: mappedCorrect,
      difficulty: form.difficulty,
    };

    try {
      if (editingId) {
        await updateQuestion(editingId, payload);
        setEditingId(null);
        setForm(makeEmptyForm(form.category, form.difficulty));
        setSavedBanner("Question updated");
      } else {
        await createQuestion(payload);
        // Keep the chosen topic & difficulty selected so adding multiple questions to one topic is fast
        setForm(makeEmptyForm(form.category, form.difficulty));
        setSavedBanner("Question added to topic");
      }
      loadQuestions();
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save question");
    }
  };

  const handleEdit = (q) => {
    setEditingId(q._id);
    setSavedBanner("");
    setForm({
      category: q.category?._id || q.category,
      text: q.text,
      options: [...q.options, ...Array(Math.max(0, 4 - q.options.length)).fill("")].slice(
        0,
        Math.max(4, q.options.length)
      ),
      correctAnswerIndex: q.correctAnswerIndex,
      difficulty: q.difficulty,
    });
  };

  const handleDelete = async (id) => {
    try {
      await deleteQuestion(id);
      loadQuestions();
      loadCategories();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete question");
    }
  };

  if (!questions) return <Loader label="Loading question bank" />;

  return (
    <div className="space-y-6 animate-fade-rise">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">Questions</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Add and organize questions under any topic. The selected topic stays locked while adding questions in sequence.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="card lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium text-[var(--text-primary)]">
              {editingId ? "Edit question" : "Add question"}
            </h2>
            <button
              type="button"
              onClick={() => setShowNewTopic((s) => !s)}
              className="text-xs font-medium text-[var(--accent-ink)] inline-flex items-center gap-1 hover:underline"
            >
              <Plus size={13} strokeWidth={1.5} />
              <span>New topic</span>
            </button>
          </div>

          {showNewTopic && (
            <form
              onSubmit={handleCreateInlineTopic}
              className="p-3 rounded-lg bg-[var(--bg-raised)] border border-[var(--border-hairline)] flex gap-2"
            >
              <input
                required
                className="input-field h-9 text-xs flex-1"
                placeholder="Topic name"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
              />
              <button type="submit" disabled={creatingTopic} className="btn-primary h-9 px-3 text-xs">
                {creatingTopic ? "Adding" : "Create"}
              </button>
            </form>
          )}

          {error && (
            <div className="text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-3 py-2 rounded-lg">
              {error}
            </div>
          )}
          {savedBanner && (
            <div className="text-sm text-[var(--positive)] bg-[var(--positive-surface)] px-3 py-2 rounded-lg">
              {savedBanner}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1.5 text-[var(--text-secondary)]">Topic</label>
                <select
                  required
                  className="input-field"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="">Select topic</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1.5 text-[var(--text-secondary)]">Difficulty</label>
                <select
                  className="input-field"
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                >
                  <option value="easy">Easy (10 pts)</option>
                  <option value="medium">Medium (20 pts)</option>
                  <option value="hard">Hard (30 pts)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1.5 text-[var(--text-secondary)]">Question prompt</label>
              <textarea
                required
                placeholder="Enter the question"
                className="input-field"
                rows={3}
                value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Options (mark the correct answer)
                </label>
                {form.options.length < 6 && (
                  <button
                    type="button"
                    onClick={addOptionSlot}
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    + Add option
                  </button>
                )}
              </div>

              {form.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, correctAnswerIndex: i })}
                    aria-label={`Mark option ${String.fromCharCode(65 + i)} as correct`}
                    className={`w-8 h-9 shrink-0 rounded-lg border font-mono text-xs flex items-center justify-center transition-colors duration-150 ease-snappy ${
                      form.correctAnswerIndex === i
                        ? "border-[var(--positive)] bg-[var(--positive-surface)] text-[var(--positive)] font-medium"
                        : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {form.correctAnswerIndex === i ? <Check size={14} strokeWidth={2} /> : String.fromCharCode(65 + i)}
                  </button>
                  <input
                    className="input-field flex-1"
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    value={opt}
                    onChange={(e) => handleOptionChange(i, e.target.value)}
                  />
                  {form.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOptionSlot(i)}
                      className="w-8 h-9 shrink-0 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--negative)]"
                      aria-label="Remove option"
                    >
                      <X size={14} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn-accent flex-1">
                {editingId ? "Update question" : "Add question"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditingId(null);
                    setForm(makeEmptyForm(filterCategory));
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="card !p-0 overflow-hidden lg:col-span-7">
          <div className="p-4 border-b border-[var(--border-hairline)] flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                size={15}
                strokeWidth={1.5}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                className="input-field pl-9"
                placeholder="Search questions"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <select
              className="input-field w-40"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
            >
              <option value="">All topics</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.questionCount ?? 0})
                </option>
              ))}
            </select>

            <select
              className="input-field w-32"
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
            >
              <option value="">All levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="px-4 py-2 bg-[var(--bg-raised)] border-b border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Question bank</span>
            <span className="font-mono num-tabular">{questions.length} results</span>
          </div>

          <div className="max-h-[640px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {questions.map((q) => (
              <div key={q._id} className="p-4 space-y-2.5">
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <p className="font-medium text-sm text-[var(--text-primary)] leading-snug">{q.text}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span>{q.category?.name || "Uncategorized"}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1.5 capitalize">
                        <span className={`w-1.5 h-1.5 rounded-full ${DIFFICULTY_DOT[q.difficulty] || "bg-[var(--text-muted)]"}`} />
                        {q.difficulty}
                      </span>
                      <span>·</span>
                      <span className="font-mono num-tabular">{q.points} pts</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(q)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                      aria-label="Edit question"
                    >
                      <Pencil size={14} strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(q._id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--negative-surface)] hover:text-[var(--negative)]"
                      aria-label="Delete question"
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt, idx) => {
                    const isAnswer = idx === q.correctAnswerIndex;
                    return (
                      <div
                        key={idx}
                        className={`text-xs px-2.5 py-1.5 rounded border flex items-center gap-2 ${
                          isAnswer
                            ? "border-[var(--positive)]/40 bg-[var(--positive-surface)] text-[var(--text-primary)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)]"
                        }`}
                      >
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="truncate">{opt}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {questions.length === 0 && (
              <p className="p-8 text-sm text-[var(--text-muted)] text-center">No matching questions</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
