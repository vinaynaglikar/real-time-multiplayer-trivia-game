import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, KeyRound, Play, SlidersHorizontal, Users } from "lucide-react";
import { getMyDashboard, getOpenQuizzes } from "../services/gameService";
import useAuth from "../hooks/useAuth";
import useSocket from "../hooks/useSocket";
import Loader from "../components/Loader";

const StatCard = ({ label, value, highlight = false }) => (
  <div className="card !p-5">
    <p className="text-xs text-[var(--text-muted)] mb-2">{label}</p>
    <p
      className={`text-2xl sm:text-3xl font-medium num-tabular leading-none ${
        highlight ? "text-[var(--accent-ink)]" : "text-[var(--text-primary)]"
      }`}
    >
      {value}
    </p>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [openQuizzes, setOpenQuizzes] = useState([]);
  const [joiningCode, setJoiningCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getMyDashboard(), getOpenQuizzes().catch(() => [])])
      .then(([dash, quizzes]) => {
        setData(dash);
        setOpenQuizzes(quizzes);
      })
      .catch((err) => setError(err.response?.data?.message || "Failed to load dashboard"));
  }, []);

  const handleJoinQuiz = (quiz) => {
    if (!socket) return setJoinError("Connecting to game server, try again in a moment");
    setJoinError("");
    setJoiningCode(quiz.roomCode);

    socket.emit("room:join", { roomCode: quiz.roomCode }, (res) => {
      setJoiningCode("");
      if (res?.error) return setJoinError(res.error);
      navigate(`/room/${quiz.roomCode}`, { state: { isHost: res?.room?.hostUserId === user?._id } });
    });
  };

  if (error) return <p className="text-center text-[var(--negative)] mt-12 text-sm">{error}</p>;
  if (!data) return <Loader label="Loading dashboard" />;

  const { stats, recentMatches, username } = data;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8 animate-fade-rise">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--text-primary)]">
            Overview
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">Signed in as {username}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/create-room" className="btn-accent">
            <Plus size={16} strokeWidth={1.5} />
            <span>Host a game</span>
          </Link>
          <Link to="/join-room" className="btn-secondary">
            <KeyRound size={16} strokeWidth={1.5} />
            <span>Join by code</span>
          </Link>
          {user?.role === "admin" && (
            <Link to="/admin/quizzes" className="btn-secondary">
              <SlidersHorizontal size={16} strokeWidth={1.5} />
              <span>Arrange quiz</span>
            </Link>
          )}
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-[var(--text-primary)]">Open quizzes</h2>
          <span className="font-mono text-xs text-[var(--text-muted)] num-tabular">
            {openQuizzes.length} available
          </span>
        </div>

        {joinError && (
          <div className="text-sm text-[var(--negative)] bg-[var(--negative-surface)] border border-[var(--negative)]/30 px-4 py-2.5 rounded-lg">
            {joinError}
          </div>
        )}

        {openQuizzes.length === 0 ? (
          <div className="card !py-8 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No public quizzes are open right now. Host your own room or join with a code.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {openQuizzes.map((quiz) => {
              const topicNames =
                quiz.topics && quiz.topics.length > 0
                  ? quiz.topics.map((t) => t.name).join(", ")
                  : "All topics";
              const isLive = quiz.status === "live";
              return (
                <div key={quiz._id} className="card !p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-base font-medium text-[var(--text-primary)] leading-snug">
                        {quiz.title}
                      </h3>
                      <span className="ticket-code shrink-0">{quiz.roomCode}</span>
                    </div>
                    {quiz.description && (
                      <p className="text-sm text-[var(--text-secondary)] line-clamp-2">{quiz.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                      <span>{topicNames}</span>
                      <span>·</span>
                      <span className="capitalize">{quiz.difficulty}</span>
                      <span>·</span>
                      <span className="font-mono num-tabular">{quiz.questionCount} questions</span>
                      <span>·</span>
                      <span className="font-mono num-tabular">{quiz.timeLimit}s</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isLive ? "bg-[var(--accent)]" : "bg-[var(--positive)]"
                        }`}
                      />
                      <span>{isLive ? "In progress" : "Open lobby"}</span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span className="inline-flex items-center gap-1 font-mono num-tabular text-[var(--text-muted)]">
                        <Users size={13} strokeWidth={1.5} />
                        {quiz.livePlayerCount ?? 0}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isLive || joiningCode === quiz.roomCode}
                      onClick={() => handleJoinQuiz(quiz)}
                      className="btn-primary h-8 px-3 text-xs"
                    >
                      <Play size={13} strokeWidth={1.5} />
                      <span>
                        {joiningCode === quiz.roomCode ? "Joining" : isLive ? "Started" : "Join quiz"}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total score" value={stats.totalScore} highlight />
        <StatCard label="Games played" value={stats.totalGames} />
        <StatCard label="Win rate" value={`${stats.winPercentage}%`} />
        <StatCard label="Accuracy" value={`${stats.accuracy}%`} />
        <StatCard label="Wins" value={stats.wins} />
        <StatCard label="Losses" value={stats.losses} />
        <StatCard label="Average score" value={stats.averageScore} />
        <StatCard label="Highest score" value={stats.highestScore} />
      </section>

      <section className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-medium text-[var(--text-primary)]">Recent matches</h2>
          {recentMatches.length > 0 && (
            <Link to="/history" className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              View all
            </Link>
          )}
        </div>
        {recentMatches.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            No matches played yet. Host a game or join an open quiz above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[var(--text-muted)] border-b border-[var(--border-hairline)]">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Topic</th>
                  <th className="py-2.5 pr-4 font-medium">Difficulty</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Your score</th>
                  <th className="py-2.5 font-medium text-right">Winner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {recentMatches.map((m) => {
                  const mine = m.players.find((p) => p.username === username);
                  return (
                    <tr key={m._id}>
                      <td className="py-3 pr-4 font-mono text-xs text-[var(--text-secondary)] num-tabular">
                        {new Date(m.playedAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 text-[var(--text-primary)]">{m.categoryName}</td>
                      <td className="py-3 pr-4 capitalize text-[var(--text-secondary)]">{m.difficulty}</td>
                      <td className="py-3 pr-4 text-right font-mono num-tabular text-[var(--text-primary)]">
                        {mine?.score ?? "-"}
                      </td>
                      <td className="py-3 text-right text-[var(--text-secondary)]">{m.winnerUsername}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
