import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  Filler,
} from "chart.js";
import { getAdminStats } from "../../services/adminService";
import Loader from "../../components/Loader";

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement, Tooltip, Filler);

const StatCard = ({ label, value, accent = false }) => (
  <div className="card !p-5">
    <p className="text-xs text-[var(--text-muted)] mb-2">{label}</p>
    <p
      className={`text-2xl sm:text-3xl font-medium num-tabular leading-none ${
        accent ? "text-[var(--accent-ink)]" : "text-[var(--text-primary)]"
      }`}
    >
      {value}
    </p>
  </div>
);

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getAdminStats()
      .then(setStats)
      .catch((err) => setError(err.response?.data?.message || "Failed to load stats"));
  }, []);

  if (error) return <p className="text-sm text-[var(--negative)]">{error}</p>;
  if (!stats) return <Loader label="Loading platform stats" />;

  const activityChart = {
    labels: stats.matchesPerDay.map((d) => d._id),
    datasets: [
      {
        label: "Matches",
        data: stats.matchesPerDay.map((d) => d.count),
        borderColor: "#d97706",
        backgroundColor: "rgba(217, 119, 6, 0.08)",
        borderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "#85858b", font: { family: "JetBrains Mono", size: 11 } },
      },
      y: {
        beginAtZero: true,
        ticks: { precision: 0, color: "#85858b", font: { family: "JetBrains Mono", size: 11 } },
        grid: { color: "rgba(133, 133, 139, 0.14)" },
      },
    },
  };

  const maxTopicCount = Math.max(1, ...stats.questionsByCategory.map((c) => c.count));

  return (
    <div className="space-y-6 animate-fade-rise">
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-[var(--text-primary)]">Overview</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Platform activity and question coverage</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total questions" value={stats.questionCount} accent />
        <StatCard label="Topics" value={stats.categoryCount} />
        <StatCard label="Matches played" value={stats.matchCount} />
        <StatCard label="Registered users" value={stats.userCount} />
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="card lg:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-medium text-[var(--text-primary)]">Matches played (last 14 days)</h2>
            <span className="font-mono text-xs text-[var(--text-muted)]">Daily count</span>
          </div>
          {activityChart.labels.length > 0 ? (
            <div className="h-72">
              <Line data={activityChart} options={chartOptions} />
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)] py-12 text-center">No matches recorded in the last 14 days</p>
          )}
        </div>

        <div className="card lg:col-span-4">
          <h2 className="text-base font-medium text-[var(--text-primary)] mb-4">Questions by topic</h2>
          {stats.questionsByCategory.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No topic questions yet</p>
          ) : (
            <ul className="space-y-3">
              {stats.questionsByCategory.map((c) => (
                <li key={c.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--text-primary)] truncate pr-2">{c.name}</span>
                    <span className="font-mono text-xs text-[var(--text-secondary)] num-tabular shrink-0">
                      {c.count}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-raised)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${Math.round((c.count / maxTopicCount) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="text-base font-medium text-[var(--text-primary)] mb-4">Top players</h2>
        {stats.topPlayers.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No completed games yet</p>
        ) : (
          <ol className="divide-y divide-[var(--border-hairline)]">
            {stats.topPlayers.map((p, i) => (
              <li key={p._id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex items-center gap-3">
                  <span className="w-6 font-mono text-xs text-[var(--text-muted)] num-tabular">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-medium text-[var(--text-primary)]">{p.username}</span>
                </span>
                <span className="font-mono font-medium num-tabular text-[var(--accent-ink)]">
                  {p.stats.totalScore} pts
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
