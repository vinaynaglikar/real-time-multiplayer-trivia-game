import { useEffect, useRef, useState } from "react";
import { useLocation, useParams, useNavigate } from "react-router-dom";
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
  const answerStartRef = useRef(Date.now());

  const isHost = location.state?.isHost;

  useEffect(() => {
    if (!socket) return;

    const onRoomUpdate = (r) => setRoom(r);
    const onPlayerJoined = () => {};
    const onPlayerLeft = () => {};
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
    socket.on("room:playerJoined", onPlayerJoined);
    socket.on("room:playerLeft", onPlayerLeft);
    socket.on("game:question", onQuestion);
    socket.on("game:timeUp", onTimeUp);
    socket.on("game:scoreboard", onScoreboard);
    socket.on("game:over", onGameOver);

    return () => {
      socket.off("room:update", onRoomUpdate);
      socket.off("room:playerJoined", onPlayerJoined);
      socket.off("room:playerLeft", onPlayerLeft);
      socket.off("game:question", onQuestion);
      socket.off("game:timeUp", onTimeUp);
      socket.off("game:scoreboard", onScoreboard);
      socket.off("game:over", onGameOver);
    };
  }, [socket]);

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

  if (!connected) return <Loader label="Connecting to game server..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide">Room Code</p>
          <p className="text-3xl font-bold tracking-widest text-brand-600 dark:text-brand-400">{roomCode}</p>
        </div>
        {(phase === "playing" || phase === "answered") && question && (
          <Timer endsAt={question.endsAt} timeLimit={question.timeLimit} />
        )}
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-300 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      {phase === "lobby" && (
        <div className="card mb-6">
          <h2 className="font-semibold mb-4">Players in Lobby</h2>
          <ul className="space-y-2 mb-6">
            {(room?.players || []).map((p) => (
              <li key={p.userId} className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 flex justify-between">
                <span>{p.username}</span>
                {p.userId === room?.hostUserId && (
                  <span className="text-xs text-brand-600 dark:text-brand-400 font-semibold">HOST</span>
                )}
              </li>
            ))}
          </ul>

          {isHost ? (
            <button onClick={handleStart} disabled={starting} className="btn-primary w-full">
              {starting ? "Starting..." : "Start Game"}
            </button>
          ) : (
            <p className="text-sm text-gray-400 text-center">Waiting for the host to start the game...</p>
          )}
        </div>
      )}

      {(phase === "playing" || phase === "answered" || phase === "timeUp") && question && (
        <>
          <QuestionCard
            question={question}
            selectedIndex={selectedIndex}
            revealIndex={revealIndex}
            onSelect={handleAnswer}
            disabled={phase !== "playing"}
          />
          <div className="mt-6">
            <Scoreboard players={scoreboard} />
          </div>
        </>
      )}

      {phase === "finished" && finalResults && (
        <div className="space-y-6">
          <div className="card text-center">
            <p className="text-sm text-gray-400 uppercase tracking-wide mb-1">Winner</p>
            <p className="text-3xl font-bold text-brand-600 dark:text-brand-400">
              🏆 {finalResults.winner?.username || "N/A"}
            </p>
            <p className="text-gray-500">{finalResults.winner?.score ?? 0} points</p>
          </div>
          <Scoreboard players={finalResults.leaderboard} title="Final Leaderboard" />
          <div className="flex gap-4">
            <button onClick={() => navigate("/dashboard")} className="btn-primary flex-1">
              Back to Dashboard
            </button>
            <button onClick={() => navigate("/create-room")} className="btn-secondary flex-1">
              Host Another Game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
