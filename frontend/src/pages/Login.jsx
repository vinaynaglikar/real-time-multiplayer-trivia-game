import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 px-6 animate-fade-rise">
      <div className="card">
        <h1 className="text-2xl font-medium tracking-tight mb-1 text-[var(--text-primary)]">Log in</h1>
        <p className="text-sm text-[var(--text-secondary)] mb-6">
          Sign in to join or host a live trivia room
        </p>

        {error && (
          <div className="mb-4 text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-3 py-2.5 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Email</label>
            <input
              type="email"
              required
              className="input-field"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1.5 text-[var(--text-primary)]">Password</label>
            <input
              type="password"
              required
              className="input-field"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <button type="submit" disabled={loading} className="btn-accent w-full">
            {loading ? "Signing in" : "Log in"}
          </button>
        </form>

        <p className="text-sm text-[var(--text-secondary)] mt-5 text-center">
          No account yet?{" "}
          <Link to="/register" className="text-[var(--accent-ink)] font-medium hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
