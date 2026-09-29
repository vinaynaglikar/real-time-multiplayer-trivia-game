import { useEffect, useState } from "react";
import { getCategories } from "../../services/gameService";
import { createCategory, updateCategory, deleteCategory } from "../../services/adminService";
import Loader from "../../components/Loader";

export default function ManageCategories() {
  const [categories, setCategories] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const load = () => getCategories().then(setCategories).catch(() => setError("Failed to load categories"));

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
      setError(err.response?.data?.message || "Failed to save category");
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat._id);
    setForm({ name: cat.name, description: cat.description || "" });
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this category? This only works if no questions use it.")) return;
    try {
      await deleteCategory(id);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete category");
    }
  };

  if (!categories) return <Loader label="Loading categories..." />;

  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="card md:col-span-1 h-fit">
        <h3 className="font-semibold mb-4">{editingId ? "Edit Category" : "New Category"}</h3>
        {error && <p className="text-sm text-red-500 mb-3">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            required
            placeholder="Name"
            className="input-field"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <textarea
            placeholder="Description (optional)"
            className="input-field"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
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
                  setForm({ name: "", description: "" });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card md:col-span-2 !p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500">
            <tr>
              <th className="py-3 px-4 text-left">Name</th>
              <th className="py-3 px-4 text-left">Slug</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c._id} className="border-t border-gray-100 dark:border-gray-800/60">
                <td className="py-3 px-4">{c.name}</td>
                <td className="py-3 px-4 text-gray-400">{c.slug}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button onClick={() => handleEdit(c)} className="text-brand-600 dark:text-brand-400 text-xs font-medium">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(c._id)} className="text-red-500 text-xs font-medium">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
