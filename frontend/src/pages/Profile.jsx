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
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="card">
        <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Your Profile</h1>

        {message && (
          <div className="mb-4 text-sm text-green-600 bg-green-50 dark:bg-green-900/30 dark:text-green-300 px-3 py-2 rounded-lg">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-300 px-3 py-2 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Email</label>
            <input className="input-field opacity-60" value={user?.email || ""} disabled />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Username</label>
            <input
              className="input-field"
              value={username}
              minLength={3}
              maxLength={20}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
