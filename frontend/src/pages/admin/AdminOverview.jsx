import { useEffect, useState } from "react";
import { Bar, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { getAdminStats } from "../../services/adminService";
import Loader from "../../components/Loader";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

const StatCard = ({ label, value }) => (
  <div className="card !p-4 text-center">
    <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{value}</p>
    <p className="text-xs text-gray-500 mt-1">{label}</p>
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

  if (error) return <p className="text-red-500">{error}</p>;
  if (!stats) return <Loader label="Loading platform stats..." />;

  const categoryChart = {
    labels: stats.questionsByCategory.map((c) => c.name),
    datasets: [
      {
        label: "Questions",
        data: stats.questionsByCategory.map((c) => c.count),
        backgroundColor: "#6366f1",
        borderRadius: 6,
      },
    ],
  };

  const activityChart = {
    labels: stats.matchesPerDay.map((d) => d._id),
    datasets: [
      {
        label: "Matches played",
        data: stats.matchesPerDay.map((d) => d.count),
        borderColor: "#4f46e5",
        backgroundColor: "rgba(99,102,241,0.2)",
        tension: 0.3,
        fill: true,
      },
    ],
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Users" value={stats.userCount} />
        <StatCard label="Questions" value={stats.questionCount} />
        <StatCard label="Categories" value={stats.categoryCount} />
        <StatCard label="Matches Played" value={stats.matchCount} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="font-semibold mb-4">Questions by Category</h3>
          {categoryChart.labels.length > 0 ? (
            <Bar data={categoryChart} options={{ plugins: { legend: { display: false } } }} />
          ) : (
            <p className="text-sm text-gray-400">No question data yet.</p>
          )}
        </div>
        <div className="card">
          <h3 className="font-semibold mb-4">Matches Played (Last 14 Days)</h3>
          {activityChart.labels.length > 0 ? (
            <Line data={activityChart} options={{ plugins: { legend: { display: false } } }} />
          ) : (
            <p className="text-sm text-gray-400">No matches played recently.</p>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="font-semibold mb-4">Top Players</h3>
        <ol className="space-y-2">
          {stats.topPlayers.map((p, i) => (
            <li key={p._id} className="flex justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60">
              <span>
                {i + 1}. {p.username}
              </span>
              <span className="font-semibold text-brand-600 dark:text-brand-400">{p.stats.totalScore} pts</span>
            </li>
          ))}
          {stats.topPlayers.length === 0 && <p className="text-sm text-gray-400">No players yet.</p>}
        </ol>
      </div>
    </div>
  );
}
