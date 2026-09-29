import { useEffect, useState } from "react";
import { getAllUsers, updateUserRole, deleteUser } from "../../services/adminService";
import Loader from "../../components/Loader";
import useAuth from "../../hooks/useAuth";

export default function ManageUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");

  const load = () => getAllUsers().then(setUsers).catch(() => setError("Failed to load users"));

  useEffect(() => {
    load();
  }, []);

  const toggleRole = async (u) => {
    const newRole = u.role === "admin" ? "player" : "admin";
    try {
      await updateUserRole(u._id, newRole);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update role");
    }
  };

  const handleDelete = async (u) => {
    if (u._id === currentUser._id) return alert("You can't delete your own account here.");
    if (!confirm(`Delete user "${u.username}"? This cannot be undone.`)) return;
    try {
      await deleteUser(u._id);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete user");
    }
  };

  if (!users) return <Loader label="Loading users..." />;

  return (
    <div className="card !p-0 overflow-hidden">
      {error && <p className="text-sm text-red-500 p-4">{error}</p>}
      <table className="w-full text-sm">
        <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500">
          <tr>
            <th className="py-3 px-4 text-left">Username</th>
            <th className="py-3 px-4 text-left">Email</th>
            <th className="py-3 px-4 text-left">Role</th>
            <th className="py-3 px-4 text-right">Games</th>
            <th className="py-3 px-4 text-right">Score</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u._id} className="border-t border-gray-100 dark:border-gray-800/60">
              <td className="py-3 px-4">{u.username}</td>
              <td className="py-3 px-4 text-gray-400">{u.email}</td>
              <td className="py-3 px-4 capitalize">{u.role}</td>
              <td className="py-3 px-4 text-right">{u.stats?.totalGames ?? 0}</td>
              <td className="py-3 px-4 text-right">{u.stats?.totalScore ?? 0}</td>
              <td className="py-3 px-4 text-right space-x-2">
                <button onClick={() => toggleRole(u)} className="text-brand-600 dark:text-brand-400 text-xs font-medium">
                  {u.role === "admin" ? "Demote" : "Promote"}
                </button>
                <button onClick={() => handleDelete(u)} className="text-red-500 text-xs font-medium">
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
