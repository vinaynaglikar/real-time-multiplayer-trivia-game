import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Users } from "lucide-react";
import useSocket from "../hooks/useSocket";
import useAuth from "../hooks/useAuth";
import { getOpenQuizzes } from "../services/gameService";
import Loader from "../components/Loader";

export default function JoinRoom() {
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState("");
  const [openQuizzes, setOpenQuizzes] = useState([]);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    getOpenQuizzes().then(setOpenQuizzes).catch(() => {});
  }, []);

  const joinByCode = (code) => {
    if (!socket) return setError("Connecting to server, try again in a moment");
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;
    setJoining(true);
    setError("");

    socket.emit("room:join", { roomCode: cleanCode }, (res) => {
      setJoining(false);
      if (res?.error) return setError(res.error);
      navigate(`/room/${cleanCode}`, {
        state: { isHost: res?.room?.hostUserId === user?._id },
      });
    });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    joinByCode(roomCode);
  };

  if (!connected) return <Loader label="Connecting to game server" />;

  return (
    <div className="max-w-2xl mx-auto px-6 py-10 space-y-8 animate-fade-rise">
      <div className="card">
        <h1 className="text-2xl font-medium tracking-tight mb-1 text-[var(--text-primary)]">Join a game</h1>
        <p className="text-sm text-[var(--text-secondary)] mb-6">
          Enter a six-character room code or pick an open quiz below.
        </p>

        {error && (
          <div className="mb-4 text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-3 py-2.5 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleJoin} className="flex flex-col sm:flex-row gap-3">
          <input
            required
            className="input-field font-mono tracking-[0.25em] text-center text-lg font-medium uppercase flex-1"
            maxLength={6}
            placeholder="K7M4P2"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          />
          <button type="submit" disabled={joining} className="btn-accent sm:w-40">
            {joining ? "Joining" : "Join room"}
          </button>
        </form>
      </div>

      {openQuizzes.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base font-medium text-[var(--text-primary)]">Open quizzes</h2>
          <div className="space-y-3">
            {openQuizzes.map((quiz) => {
              const topicNames =
                quiz.topics && quiz.topics.length > 0
                  ? quiz.topics.map((t) => t.name).join(", ")
                  : "All topics";
              const isLive = quiz.status === "live";
              return (
                <div key={quiz._id} className="card !p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-medium text-sm text-[var(--text-primary)]">{quiz.title}</span>
                      <span className="ticket-code">{quiz.roomCode}</span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {topicNames} · <span className="capitalize">{quiz.difficulty}</span> ·{" "}
                      <span className="font-mono num-tabular">{quiz.questionCount} questions</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--text-muted)] num-tabular">
                      <Users size={13} strokeWidth={1.5} />
                      {quiz.livePlayerCount ?? 0}
                    </span>
                    <button
                      type="button"
                      disabled={isLive || joining}
                      onClick={() => joinByCode(quiz.roomCode)}
                      className="btn-primary h-9 px-3.5 text-xs"
                    >
                      <Play size={13} strokeWidth={1.5} />
                      <span>{isLive ? "In progress" : "Join"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
