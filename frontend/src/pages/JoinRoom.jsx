import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useSocket from "../hooks/useSocket";
import Loader from "../components/Loader";

export default function JoinRoom() {
  const { socket, connected } = useSocket();
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!socket) return setError("Connecting to server, try again in a moment.");
    setJoining(true);
    setError("");

    socket.emit("room:join", { roomCode: roomCode.trim().toUpperCase() }, (res) => {
      setJoining(false);
      if (res?.error) return setError(res.error);
      navigate(`/room/${roomCode.trim().toUpperCase()}`, { state: { isHost: false } });
    });
  };

  if (!connected) return <Loader label="Connecting to game server..." />;

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="card">
        <h1 className="text-2xl font-bold mb-6 text-gray-900 dark:text-gray-100">Join a Game</h1>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-300 px-3 py-2 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Room Code</label>
            <input
              required
              className="input-field uppercase tracking-widest text-center text-xl font-bold"
              maxLength={6}
              placeholder="XXXXX"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            />
          </div>
          <button type="submit" disabled={joining} className="btn-primary w-full">
            {joining ? "Joining..." : "Join Room"}
          </button>
        </form>
      </div>
    </div>
  );
}
