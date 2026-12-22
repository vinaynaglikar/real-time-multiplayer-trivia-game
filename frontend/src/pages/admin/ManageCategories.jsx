import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { getCategories } from "../../services/gameService";
import { createCategory, updateCategory, deleteCategory } from "../../services/adminService";
import Loader from "../../components/Loader";

export default function ManageCategories() {
  const [categories, setCategories] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const load = () => getCategories().then(setCategories).catch(() => setError("Failed to load topics"));

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await updateCategory(editingId, form);
      } else {
        await createCategory(form);
      }
      setForm({ name: "", description: "" });
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save topic");
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat._id);
    setForm({ name: cat.name, description: cat.description || "" });
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await deleteCategory(id);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete topic");
    }
  };

  if (!categories) return <Loader label="Loading topics" />;

  return (
    <div className="space-y-6 animate-fade-rise">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">Topics</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Create quiz topics and jump directly into adding questions for each one.
        </p>
      </div>

      {error && (
        <div className="text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-4 py-2.5 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-12 gap-6 items-start">
        <div className="card md:col-span-4 space-y-4">
          <h2 className="text-base font-medium text-[var(--text-primary)]">
            {editingId ? "Edit topic" : "New topic"}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-medium block mb-1.5 text-[var(--text-secondary)]">Name</label>
              <input
                required
                placeholder="React & TypeScript"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1.5 text-[var(--text-secondary)]">
                Description <span className="font-normal text-[var(--text-muted)]">(optional)</span>
              </label>
              <textarea
                placeholder="What this topic covers"
                className="input-field"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button type="submit" className="btn-accent flex-1">
                {editingId ? "Update topic" : "Create topic"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditingId(null);
                    setForm({ name: "", description: "" });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="card md:col-span-8 !p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--text-muted)] bg-[var(--bg-raised)] border-b border-[var(--border-hairline)]">
                <th className="py-3 px-4 font-medium">Topic</th>
                <th className="py-3 px-4 font-medium">Slug</th>
                <th className="py-3 px-4 font-medium text-right">Questions</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {categories.map((c) => (
                <tr key={c._id}>
                  <td className="py-3 px-4 font-medium text-[var(--text-primary)]">{c.name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[var(--text-muted)]">{c.slug}</td>
                  <td className="py-3 px-4 text-right font-mono num-tabular text-[var(--text-secondary)]">
                    {c.questionCount ?? 0}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/admin/questions?category=${c._id}`}
                        className="btn-secondary h-7 px-2.5 text-xs"
                      >
                        <Plus size={12} strokeWidth={1.5} />
                        <span>Add questions</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleEdit(c)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]"
                        aria-label="Edit topic"
                      >
                        <Pencil size={13} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c._id)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--negative)]"
                        aria-label="Delete topic"
                      >
                        <Trash2 size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-sm text-[var(--text-muted)]">
                    No topics yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
