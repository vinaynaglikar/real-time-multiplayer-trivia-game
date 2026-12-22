import { useEffect, useRef, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { Award, Copy, Check, Link as LinkIcon, Play } from "lucide-react";
import useSocket from "../hooks/useSocket";
import Timer from "../components/Timer";
import QuestionCard from "../components/QuestionCard";
import Scoreboard from "../components/Scoreboard";
import Loader from "../components/Loader";
import useAuth from "../hooks/useAuth";

export default function GameRoom() {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { socket, connected } = useSocket();
  const { user } = useAuth();

  const [phase, setPhase] = useState("lobby"); // lobby | playing | answered | timeUp | finished
  const [room, setRoom] = useState(null);
  const [question, setQuestion] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [revealIndex, setRevealIndex] = useState(null);
  const [scoreboard, setScoreboard] = useState([]);
  const [finalResults, setFinalResults] = useState(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState("");
  const joinedRef = useRef(false);
  const answerStartRef = useRef(Date.now());

  const isHost = Boolean(
    (room?.hostUserId && user?._id && room.hostUserId === user._id) || location.state?.isHost
  );

  useEffect(() => {
    if (!socket || !connected) return;

    const onRoomUpdate = (r) => setRoom(r);
    const onQuestion = (q) => {
      setQuestion(q);
      setSelectedIndex(null);
      setRevealIndex(null);
      setPhase("playing");
      answerStartRef.current = Date.now();
    };
    const onTimeUp = ({ index, correctAnswerIndex }) => {
      setQuestion((prev) => (prev && prev.index === index ? prev : prev));
      setRevealIndex(correctAnswerIndex);
      setPhase("timeUp");
    };
    const onScoreboard = ({ players }) => setScoreboard(players);
    const onGameOver = (results) => {
      setFinalResults(results);
      setPhase("finished");
    };

    socket.on("room:update", onRoomUpdate);
    socket.on("game:question", onQuestion);
    socket.on("game:timeUp", onTimeUp);
    socket.on("game:scoreboard", onScoreboard);
    socket.on("game:over", onGameOver);

    // Ensure direct link navigation or page refresh joins/syncs the socket room automatically.
    if (!joinedRef.current && roomCode) {
      joinedRef.current = true;
      socket.emit("room:join", { roomCode }, (res) => {
        if (res?.error && phase === "lobby") {
          setError(res.error);
        } else if (res?.room) {
          setRoom(res.room);
        }
      });
    }

    return () => {
      socket.off("room:update", onRoomUpdate);
      socket.off("game:question", onQuestion);
      socket.off("game:timeUp", onTimeUp);
      socket.off("game:scoreboard", onScoreboard);
      socket.off("game:over", onGameOver);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, connected, roomCode]);

  const handleStart = () => {
    setStarting(true);
    setError("");
    socket.emit("room:start", {}, (res) => {
      setStarting(false);
      if (res?.error) setError(res.error);
    });
  };

  const handleAnswer = (index) => {
    if (phase !== "playing" || selectedIndex !== null) return;
    setSelectedIndex(index);
    const timeTakenMs = Date.now() - answerStartRef.current;

    socket.emit(
      "answer:submit",
      { questionIndex: question.index, answerIndex: index, timeTakenMs },
      (res) => {
        if (res?.error) return setError(res.error);
        setRevealIndex(res.correctAnswerIndex);
        setPhase("answered");
      }
    );
  };

  const copyText = (text, key) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 1600);
  };

  if (!connected) return <Loader label="Connecting to game server" />;

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-6 animate-fade-rise">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <span className="font-mono text-2xl font-medium tracking-[0.2em] text-[var(--accent-ink)]">
              {roomCode}
            </span>
            {room?.quizTitle && (
              <span className="text-sm font-medium text-[var(--text-primary)]">
                · {room.quizTitle}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {room ? (
              <>
                <span className="capitalize">{room.difficulty}</span> ·{" "}
                <span className="font-mono num-tabular">{room.questionCount} questions</span> ·{" "}
                <span className="font-mono num-tabular">{room.timeLimit}s per question</span>
              </>
            ) : (
              "Room lobby"
            )}
          </p>
        </div>

        {(phase === "playing" || phase === "answered") && question ? (
          <Timer endsAt={question.endsAt} timeLimit={question.timeLimit} />
        ) : phase === "lobby" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(roomCode, "code")}
              className="btn-secondary h-8 px-3 text-xs"
            >
              {copied === "code" ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}
              <span>{copied === "code" ? "Copied" : "Copy code"}</span>
            </button>
            <button
              type="button"
              onClick={() => copyText(window.location.href, "link")}
              className="btn-secondary h-8 px-3 text-xs"
            >
              {copied === "link" ? <Check size={14} strokeWidth={1.5} /> : <LinkIcon size={14} strokeWidth={1.5} />}
              <span>{copied === "link" ? "Link copied" : "Invite link"}</span>
            </button>
          </div>
        ) : null}
      </div>

      {error && (
        <div className="text-sm text-[var(--negative)] bg-[var(--negative-surface)] px-4 py-2.5 rounded-lg">
          {error}
        </div>
      )}

      {phase === "lobby" && (
        <div className="card space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium text-[var(--text-primary)]">Players in lobby</h2>
            <span className="font-mono text-xs text-[var(--text-muted)] num-tabular">
              {(room?.players || []).length} connected
            </span>
          </div>

          <ul className="divide-y divide-[var(--border-hairline)]">
            {(room?.players || []).map((p) => (
              <li key={p.userId} className="py-2.5 flex items-center justify-between text-sm">
                <span className="text-[var(--text-primary)] font-medium">{p.username}</span>
                {p.userId === room?.hostUserId && (
                  <span className="font-mono text-xs text-[var(--accent-ink)]">Host</span>
                )}
              </li>
            ))}
          </ul>

          {isHost ? (
            <button type="button" onClick={handleStart} disabled={starting} className="btn-accent w-full">
              <Play size={16} strokeWidth={1.5} />
              <span>{starting ? "Starting round" : "Start quiz"}</span>
            </button>
          ) : (
            <p className="text-sm text-[var(--text-muted)] text-center py-2">
              Waiting for the host to start the quiz
            </p>
          )}
        </div>
      )}

      {(phase === "playing" || phase === "answered" || phase === "timeUp") && question && (
        <div className="space-y-6">
          <QuestionCard
            question={question}
            selectedIndex={selectedIndex}
            revealIndex={revealIndex}
            onSelect={handleAnswer}
            disabled={phase !== "playing"}
          />
          <Scoreboard players={scoreboard} />
        </div>
      )}

      {phase === "finished" && finalResults && (
        <div className="space-y-6">
          <div className="card flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-lg bg-[var(--accent-surface)] text-[var(--accent-ink)] flex items-center justify-center shrink-0">
                <Award size={20} strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Match winner</p>
                <p className="text-xl font-medium text-[var(--text-primary)]">
                  {finalResults.winner?.username || "No winner"}
                </p>
              </div>
            </div>
            <p className="font-mono text-2xl font-medium num-tabular text-[var(--accent-ink)]">
              {finalResults.winner?.score ?? 0} pts
            </p>
          </div>

          <Scoreboard players={finalResults.leaderboard} title="Final standings" />

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => navigate("/dashboard")} className="btn-primary flex-1">
              Back to dashboard
            </button>
            <button type="button" onClick={() => navigate("/create-room")} className="btn-secondary flex-1">
              Host another game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
