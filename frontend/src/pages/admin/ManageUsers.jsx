import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { getAllUsers, updateUserRole, deleteUser } from "../../services/adminService";
import Loader from "../../components/Loader";
import useAuth from "../../hooks/useAuth";

export default function ManageUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const load = () => getAllUsers().then(setUsers).catch(() => setError("Failed to load users"));

  useEffect(() => {
    load();
  }, []);

  const toggleRole = async (u) => {
    setError("");
    const newRole = u.role === "admin" ? "player" : "admin";
    try {
      await updateUserRole(u._id, newRole);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update role");
    }
  };

  const handleDelete = async (u) => {
    if (u._id === currentUser._id) {
      setError("You cannot delete your own active admin account");
      return;
    }
    try {
      await deleteUser(u._id);
      setConfirmDeleteId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user");
    }
  };

  if (!users) return <Loader label="Loading users" />;

  return (
    <div className="space-y-6 animate-fade-rise">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">Users</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Manage player and admin roles</p>
      </div>

      {error && (
        <div className="text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-4 py-2.5 rounded-lg">
          {error}
        </div>
      )}

      <div className="card !p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-[var(--text-muted)] bg-[var(--bg-raised)] border-b border-[var(--border-hairline)]">
                <th className="py-3 px-4 font-medium">Username</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium text-right">Games</th>
                <th className="py-3 px-4 font-medium text-right">Score</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 px-4 font-medium text-[var(--text-primary)]">{u.username}</td>
                  <td className="py-3 px-4 text-[var(--text-secondary)]">{u.email}</td>
                  <td className="py-3 px-4 capitalize">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          u.role === "admin" ? "bg-[var(--accent)]" : "bg-[var(--text-muted)]"
                        }`}
                      />
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono num-tabular text-[var(--text-secondary)]">
                    {u.stats?.totalGames ?? 0}
                  </td>
                  <td className="py-3 px-4 text-right font-mono num-tabular text-[var(--text-primary)]">
                    {u.stats?.totalScore ?? 0}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleRole(u)}
                        className="btn-secondary h-7 px-2.5 text-xs"
                      >
                        {u.role === "admin" ? "Demote" : "Promote"}
                      </button>
                      {confirmDeleteId === u._id ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          className="h-7 px-2.5 rounded-lg text-xs font-medium bg-[var(--negative)] text-white"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(u._id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--negative)]"
                          aria-label="Delete user"
                        >
                          <Trash2 size={13} strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
