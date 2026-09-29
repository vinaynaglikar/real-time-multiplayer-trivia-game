// Generates a short, human-friendly room code (e.g. "K7QX2") for players
// to share and type in manually to join a game.
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid confusion

const generateRoomCode = (length = 5) => {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
  }
  return code;
};

module.exports = generateRoomCode;
