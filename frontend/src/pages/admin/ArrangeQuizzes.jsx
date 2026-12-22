import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Copy,
  Check,
  Play,
  RotateCcw,
  Trash2,
  Users,
  Link as LinkIcon,
  Plus,
  X,
  Pencil,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { getCategories } from "../../services/gameService";
import {
  getAdminQuizzes,
  createAdminQuiz,
  updateAdminQuiz,
  deleteAdminQuiz,
  createCategory,
  createQuestion,
} from "../../services/adminService";
import Loader from "../../components/Loader";

const STATUS_DOT = {
  open: "bg-[var(--positive)]",
  live: "bg-[var(--accent)]",
  draft: "bg-[var(--text-muted)]",
  ended: "bg-[var(--text-muted)]",
};

const emptyDraftQuestion = () => ({
  text: "",
  options: ["", "", "", ""],
  correctAnswerIndex: 0,
  difficulty: "medium",
});

const emptyQuizForm = () => ({
  title: "",
  description: "",
  topics: [],
  difficulty: "mixed",
  timeLimit: 20,
  isPublic: true,
  customQuestions: [],
});

export default function ArrangeQuizzes() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState(null);
  const [categories, setCategories] = useState([]);

  const [editingQuizId, setEditingQuizId] = useState(null);
  const [form, setForm] = useState(emptyQuizForm);
  const [draftQ, setDraftQ] = useState(emptyDraftQuestion);
  const [editingQuestionIdx, setEditingQuestionIdx] = useState(null);
  const [alsoSaveToBank, setAlsoSaveToBank] = useState(false);

  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [creatingTopic, setCreatingTopic] = useState(false);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  const loadAll = async () => {
    try {
      const [quizData, catData] = await Promise.all([getAdminQuizzes(), getCategories()]);
      setQuizzes(quizData);
      setCategories(catData);
    } catch {
      setError("Failed to load arranged quizzes");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleTopic = (id) => {
    setForm((prev) => ({
      ...prev,
      topics: prev.topics.includes(id)
        ? prev.topics.filter((t) => t !== id)
        : [...prev.topics, id],
    }));
  };

  const handleCreateInlineTopic = async (e) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    setCreatingTopic(true);
    setError("");
    try {
      const created = await createCategory({ name: newTopicName.trim(), description: "" });
      const freshCats = await getCategories();
      setCategories(freshCats);
      setForm((prev) => ({ ...prev, topics: [...prev.topics, created._id] }));
      setNewTopicName("");
      setShowNewTopic(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create topic");
    } finally {
      setCreatingTopic(false);
    }
  };

  const handleOptionChange = (i, value) => {
    const next = [...draftQ.options];
    next[i] = value;
    setDraftQ({ ...draftQ, options: next });
  };

  const addOptionSlot = () => {
    if (draftQ.options.length >= 6) return;
    setDraftQ({ ...draftQ, options: [...draftQ.options, ""] });
  };

  const removeOptionSlot = (idx) => {
    if (draftQ.options.length <= 2) return;
    const next = draftQ.options.filter((_, i) => i !== idx);
    let nextCorrect = draftQ.correctAnswerIndex;
    if (nextCorrect === idx) nextCorrect = 0;
    else if (nextCorrect > idx) nextCorrect -= 1;
    setDraftQ({ ...draftQ, options: next, correctAnswerIndex: nextCorrect });
  };

  const validateAndBuildDraftQuestion = () => {
    const text = draftQ.text.trim();
    if (!text) return { error: "Enter a question prompt before adding it" };

    const nonEmpty = draftQ.options.map((o) => o.trim()).filter(Boolean);
    if (nonEmpty.length < 2) return { error: "Provide at least 2 non-empty options" };
    if (!draftQ.options[draftQ.correctAnswerIndex]?.trim()) {
      return { error: "The selected correct answer option cannot be empty" };
    }

    let mappedCorrect = 0;
    let seen = 0;
    draftQ.options.forEach((opt, i) => {
      if (opt.trim()) {
        if (i === draftQ.correctAnswerIndex) mappedCorrect = seen;
        seen += 1;
      }
    });

    return {
      question: {
        text,
        options: nonEmpty,
        correctAnswerIndex: mappedCorrect,
        difficulty: draftQ.difficulty,
      },
    };
  };

  const handleAddOrUpdateQuestion = () => {
    setError("");
    const { error: qErr, question } = validateAndBuildDraftQuestion();
    if (qErr) return setError(qErr);

    if (editingQuestionIdx !== null) {
      setForm((prev) => ({
        ...prev,
        customQuestions: prev.customQuestions.map((item, idx) =>
          idx === editingQuestionIdx ? question : item
        ),
      }));
      setEditingQuestionIdx(null);
    } else {
      setForm((prev) => ({
        ...prev,
        customQuestions: [...prev.customQuestions, question],
      }));
    }
    setDraftQ(emptyDraftQuestion());
  };

  const handleEditQuizQuestion = (idx) => {
    const q = form.customQuestions[idx];
    setEditingQuestionIdx(idx);
    setDraftQ({
      text: q.text,
      options: [...q.options, ...Array(Math.max(0, 4 - q.options.length)).fill("")].slice(
        0,
        Math.max(4, q.options.length)
      ),
      correctAnswerIndex: q.correctAnswerIndex,
      difficulty: q.difficulty || "medium",
    });
  };

  const handleRemoveQuizQuestion = (idx) => {
    setForm((prev) => ({
      ...prev,
      customQuestions: prev.customQuestions.filter((_, i) => i !== idx),
    }));
    if (editingQuestionIdx === idx) {
      setEditingQuestionIdx(null);
      setDraftQ(emptyDraftQuestion());
    }
  };

  const moveQuestion = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= form.customQuestions.length) return;
    const next = [...form.customQuestions];
    [next[idx], next[target]] = [next[target], next[idx]];
    setForm((prev) => ({ ...prev, customQuestions: next }));
  };

  const handleSubmitQuiz = async (status) => {
    setError("");
    if (!form.title.trim()) return setError("Quiz title is required");

    // If the admin typed a question into the composer and didn't click "Add question" yet, include it automatically
    let finalQuestions = [...form.customQuestions];
    if (draftQ.text.trim()) {
      const { error: qErr, question } = validateAndBuildDraftQuestion();
      if (qErr) return setError(qErr);
      if (editingQuestionIdx !== null) {
        finalQuestions = finalQuestions.map((item, idx) =>
          idx === editingQuestionIdx ? question : item
        );
      } else {
        finalQuestions.push(question);
      }
    }

    if (finalQuestions.length === 0) {
      return setError("Write at least 1 question for this quiz");
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        topics: form.topics,
        difficulty: form.difficulty,
        timeLimit: Number(form.timeLimit),
        questionCount: finalQuestions.length,
        customQuestions: finalQuestions,
        isPublic: form.isPublic,
        ...(editingQuizId ? {} : { status }),
      };

      if (editingQuizId) {
        await updateAdminQuiz(editingQuizId, status ? { ...payload, status } : payload);
      } else {
        await createAdminQuiz(payload);
      }

      if (alsoSaveToBank && form.topics.length > 0) {
        const primaryTopic = form.topics[0];
        await Promise.all(
          finalQuestions.map((q) =>
            createQuestion({
              category: primaryTopic,
              text: q.text,
              options: q.options,
              correctAnswerIndex: q.correctAnswerIndex,
              difficulty: q.difficulty,
            }).catch(() => {})
          )
        );
      }

      setEditingQuizId(null);
      setEditingQuestionIdx(null);
      setForm(emptyQuizForm());
      setDraftQ(emptyDraftQuestion());
      setAlsoSaveToBank(false);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save quiz");
    } finally {
      setSaving(false);
    }
  };

  const handleEditQuiz = (quiz) => {
    setError("");
    setEditingQuizId(quiz._id);
    setEditingQuestionIdx(null);
    setDraftQ(emptyDraftQuestion());
    setForm({
      title: quiz.title || "",
      description: quiz.description || "",
      topics: (quiz.topics || []).map((t) => t._id || t),
      difficulty: quiz.difficulty || "mixed",
      timeLimit: quiz.timeLimit || 20,
      isPublic: quiz.isPublic !== false,
      customQuestions: (quiz.customQuestions || []).map((q) => ({
        text: q.text,
        options: q.options,
        correctAnswerIndex: q.correctAnswerIndex,
        difficulty: q.difficulty || "medium",
      })),
    });
  };

  const handleStatusChange = async (quiz, status) => {
    setError("");
    try {
      await updateAdminQuiz(quiz._id, { status });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update quiz status");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteAdminQuiz(id);
      if (editingQuizId === id) {
        setEditingQuizId(null);
        setForm(emptyQuizForm());
      }
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete quiz");
    }
  };

  const copyValue = (text, key) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(""), 1600);
  };

  if (!quizzes) return <Loader label="Loading quiz arranger" />;

  return (
    <div className="space-y-6 animate-fade-rise">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">Arrange quizzes</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Pick a topic, write your own quiz questions, and open a live room for players to join.
        </p>
      </div>

      {error && (
        <div className="text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-4 py-2.5 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="card lg:col-span-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium text-[var(--text-primary)]">
              {editingQuizId ? "Edit arranged quiz" : "New arranged quiz"}
            </h2>
            {editingQuizId && (
              <button
                type="button"
                onClick={() => {
                  setEditingQuizId(null);
                  setEditingQuestionIdx(null);
                  setForm(emptyQuizForm());
                  setDraftQ(emptyDraftQuestion());
                }}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Quiz title</label>
              <input
                required
                className="input-field"
                placeholder="JavaScript Weekly Round"
                maxLength={100}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">
                Notes <span className="text-[var(--text-muted)] font-normal">(optional)</span>
              </label>
              <input
                className="input-field"
                placeholder="Short note shown in the lobby"
                maxLength={300}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-[var(--text-primary)]">Topic</label>
                <div className="flex items-center gap-3">
                  {form.topics.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, topics: [] }))}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNewTopic((s) => !s)}
                    className="text-xs font-medium text-[var(--accent-ink)] inline-flex items-center gap-1 hover:underline"
                  >
                    <Plus size={13} strokeWidth={1.5} />
                    <span>New topic</span>
                  </button>
                </div>
              </div>

              {showNewTopic && (
                <form
                  onSubmit={handleCreateInlineTopic}
                  className="mb-2.5 p-2.5 rounded-lg bg-[var(--bg-raised)] border border-[var(--border-hairline)] flex gap-2"
                >
                  <input
                    required
                    className="input-field h-9 text-xs flex-1"
                    placeholder="New topic name"
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                  />
                  <button type="submit" disabled={creatingTopic} className="btn-primary h-9 px-3 text-xs">
                    {creatingTopic ? "Adding" : "Create"}
                  </button>
                </form>
              )}

              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const selected = form.topics.includes(c._id);
                  return (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => toggleTopic(c._id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 ease-snappy ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-surface)] text-[var(--accent-ink)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">
                  Timer per question (sec)
                </label>
                <input
                  type="number"
                  min={15}
                  max={30}
                  className="input-field font-mono num-tabular"
                  value={form.timeLimit}
                  onChange={(e) => setForm({ ...form, timeLimit: e.target.value })}
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPublic}
                    onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
                    className="accent-[var(--accent)]"
                  />
                  <span>Show in Open Quizzes</span>
                </label>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-[var(--text-primary)]">
                {editingQuestionIdx !== null
                  ? `Editing question ${String(editingQuestionIdx + 1).padStart(2, "0")}`
                  : "Write your own questions"}
              </h3>
              <span className="font-mono text-xs text-[var(--accent-ink)] num-tabular">
                {form.customQuestions.length} added
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-hairline)] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Question prompt</label>
                <select
                  className="input-field w-36 h-8 py-1 text-xs"
                  value={draftQ.difficulty}
                  onChange={(e) => setDraftQ({ ...draftQ, difficulty: e.target.value })}
                >
                  <option value="easy">Easy (10 pts)</option>
                  <option value="medium">Medium (20 pts)</option>
                  <option value="hard">Hard (30 pts)</option>
                </select>
              </div>

              <textarea
                rows={2}
                className="input-field"
                placeholder="Write the question you want players to answer"
                value={draftQ.text}
                onChange={(e) => setDraftQ({ ...draftQ, text: e.target.value })}
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--text-muted)]">
                    Options (click letter to mark correct answer)
                  </span>
                  {draftQ.options.length < 6 && (
                    <button
                      type="button"
                      onClick={addOptionSlot}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      + Add option
                    </button>
                  )}
                </div>

                {draftQ.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftQ({ ...draftQ, correctAnswerIndex: i })}
                      aria-label={`Mark option ${String.fromCharCode(65 + i)} as correct`}
                      className={`w-8 h-9 shrink-0 rounded-lg border font-mono text-xs flex items-center justify-center transition-colors duration-150 ease-snappy ${
                        draftQ.correctAnswerIndex === i
                          ? "border-[var(--positive)] bg-[var(--positive-surface)] text-[var(--positive)] font-medium"
                          : "border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {draftQ.correctAnswerIndex === i ? (
                        <Check size={14} strokeWidth={2} />
                      ) : (
                        String.fromCharCode(65 + i)
                      )}
                    </button>
                    <input
                      className="input-field flex-1"
                      placeholder={`Option ${String.fromCharCode(65 + i)}`}
                      value={opt}
                      onChange={(e) => handleOptionChange(i, e.target.value)}
                    />
                    {draftQ.options.length > 2 && (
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
                <button
                  type="button"
                  onClick={handleAddOrUpdateQuestion}
                  className="btn-primary h-9 px-3.5 text-xs flex-1"
                >
                  <Plus size={14} strokeWidth={1.5} />
                  <span>
                    {editingQuestionIdx !== null ? "Save question changes" : "Add question to quiz"}
                  </span>
                </button>
                {editingQuestionIdx !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestionIdx(null);
                      setDraftQ(emptyDraftQuestion());
                    }}
                    className="btn-secondary h-9 px-3 text-xs"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {form.customQuestions.length > 0 && (
              <div className="rounded-xl border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
                {form.customQuestions.map((q, idx) => (
                  <div key={idx} className="p-3 bg-[var(--bg-page)] flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[var(--text-muted)] num-tabular">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <p className="text-sm font-medium text-[var(--text-primary)] leading-snug">
                          {q.text}
                        </p>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] pl-6">
                        Answer:{" "}
                        <span className="text-[var(--positive)]">
                          {String.fromCharCode(65 + q.correctAnswerIndex)}. {q.options[q.correctAnswerIndex]}
                        </span>{" "}
                        · <span className="capitalize">{q.difficulty}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveQuestion(idx, -1)}
                        className="w-7 h-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp size={13} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === form.customQuestions.length - 1}
                        onClick={() => moveQuestion(idx, 1)}
                        className="w-7 h-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown size={13} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditQuizQuestion(idx)}
                        className="w-7 h-7 rounded flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        aria-label="Edit question"
                      >
                        <Pencil size={13} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuizQuestion(idx)}
                        className="w-7 h-7 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--negative)]"
                        aria-label="Remove question"
                      >
                        <Trash2 size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {form.topics.length > 0 && !editingQuizId && (
              <label className="flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoSaveToBank}
                  onChange={(e) => setAlsoSaveToBank(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                <span>Also save these questions into the selected topic bank</span>
              </label>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmitQuiz("open")}
              className="btn-accent flex-1"
            >
              {saving ? "Saving" : editingQuizId ? "Save & keep open" : "Publish quiz"}
            </button>
            {!editingQuizId && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmitQuiz("draft")}
                className="btn-secondary"
              >
                Save draft
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          {quizzes.length === 0 ? (
            <div className="card text-sm text-[var(--text-muted)]">
              No quizzes arranged yet. Write your questions on the left and publish a room for players.
            </div>
          ) : (
            quizzes.map((quiz) => {
              const topicNames =
                quiz.topics && quiz.topics.length > 0
                  ? quiz.topics.map((t) => t.name).join(", ")
                  : "Custom topic";
              const inviteUrl = quiz.roomCode ? `${window.location.origin}/room/${quiz.roomCode}` : "";

              return (
                <div key={quiz._id} className="card !p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-base font-medium text-[var(--text-primary)]">{quiz.title}</h3>
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] capitalize">
                          <span
                            className={`w-2 h-2 rounded-full ${STATUS_DOT[quiz.status] || "bg-[var(--text-muted)]"}`}
                          />
                          {quiz.status}
                        </span>
                      </div>
                      {quiz.description && (
                        <p className="text-sm text-[var(--text-secondary)]">{quiz.description}</p>
                      )}
                      <p className="text-xs text-[var(--text-muted)]">
                        {topicNames} ·{" "}
                        <span className="font-mono num-tabular">{quiz.questionCount} questions</span> ·{" "}
                        <span className="font-mono num-tabular">{quiz.timeLimit}s</span>
                        {quiz.customQuestions?.length > 0 ? " · Custom authored" : ""}
                        {!quiz.isPublic && " · Code-only"}
                      </p>
                    </div>

                    {quiz.roomCode && <span className="ticket-code">{quiz.roomCode}</span>}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-hairline)]">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] num-tabular">
                      <Users size={13} strokeWidth={1.5} />
                      {quiz.livePlayerCount ?? 0} in lobby
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {quiz.roomCode && quiz.status === "open" && (
                        <>
                          <button
                            type="button"
                            onClick={() => copyValue(quiz.roomCode, `${quiz._id}-code`)}
                            className="btn-secondary h-8 px-2.5 text-xs"
                          >
                            {copiedId === `${quiz._id}-code` ? (
                              <Check size={13} strokeWidth={1.5} />
                            ) : (
                              <Copy size={13} strokeWidth={1.5} />
                            )}
                            <span>{copiedId === `${quiz._id}-code` ? "Copied" : "Code"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => copyValue(inviteUrl, `${quiz._id}-link`)}
                            className="btn-secondary h-8 px-2.5 text-xs"
                          >
                            {copiedId === `${quiz._id}-link` ? (
                              <Check size={13} strokeWidth={1.5} />
                            ) : (
                              <LinkIcon size={13} strokeWidth={1.5} />
                            )}
                            <span>{copiedId === `${quiz._id}-link` ? "Copied" : "Link"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/room/${quiz.roomCode}`, { state: { isHost: true } })}
                            className="btn-primary h-8 px-3 text-xs"
                          >
                            <Play size={13} strokeWidth={1.5} />
                            <span>Open lobby</span>
                          </button>
                        </>
                      )}

                      {quiz.customQuestions?.length > 0 && quiz.status !== "live" && (
                        <button
                          type="button"
                          onClick={() => handleEditQuiz(quiz)}
                          className="btn-secondary h-8 px-2.5 text-xs"
                        >
                          <Pencil size={13} strokeWidth={1.5} />
                          <span>Edit</span>
                        </button>
                      )}

                      {(quiz.status === "draft" || quiz.status === "ended") && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(quiz, "open")}
                          className="btn-secondary h-8 px-3 text-xs"
                        >
                          <RotateCcw size={13} strokeWidth={1.5} />
                          <span>{quiz.status === "draft" ? "Publish" : "Reopen"}</span>
                        </button>
                      )}

                      {quiz.status === "open" && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(quiz, "ended")}
                          className="btn-secondary h-8 px-2.5 text-xs"
                        >
                          Close
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(quiz._id)}
                        className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--negative)] transition-colors duration-150 ease-snappy"
                        aria-label="Delete quiz"
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
