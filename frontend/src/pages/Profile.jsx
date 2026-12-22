import { useState } from "react";
import useAuth from "../hooks/useAuth";
import { updateProfile } from "../services/gameService";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [username, setUsername] = useState(user?.username || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const updated = await updateProfile({ username });
      const merged = { ...user, ...updated };
      setUser(merged);
      localStorage.setItem("user", JSON.stringify(merged));
      setMessage("Profile updated");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-10 animate-fade-rise">
      <div className="card">
        <h1 className="text-2xl font-medium tracking-tight mb-1 text-[var(--text-primary)]">Profile</h1>
        <p className="text-sm text-[var(--text-secondary)] mb-6">Account details and display name</p>

        {message && (
          <div className="mb-4 text-sm text-[var(--positive)] bg-[var(--positive-surface)] px-3 py-2.5 rounded-lg">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-3 py-2.5 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Email</label>
            <input className="input-field opacity-65" value={user?.email || ""} disabled />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Username</label>
            <input
              className="input-field"
              value={username}
              minLength={3}
              maxLength={20}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? "Saving" : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
