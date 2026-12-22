const mongoose = require("mongoose");
const Question = require("../models/Question");
const Category = require("../models/Category");
const User = require("../models/User");
const Match = require("../models/Match");
const Quiz = require("../models/Quiz");
const generateRoomCode = require("../utils/roomCode");
const { verifySocketToken } = require("../middleware/auth");

// All active rooms live in memory for the lifetime of the process, keyed
// by room code. This mirrors the original in-memory design while feeding
// persistent results into MongoDB once a game finishes.
const rooms = new Map();

const DEFAULT_TIME_LIMIT_SEC = 20; // within the 15-30s range
const MIN_TIME_LIMIT_SEC = 15;
const MAX_TIME_LIMIT_SEC = 30;

function createRoomState({ roomCode, hostSocketId, hostUser }) {
  return {
    roomCode,
    hostSocketId,
    hostUserId: hostUser._id ? hostUser._id.toString() : hostUser.id,
    players: new Map(), // socketId -> { userId, username, score, correctAnswers, wrongAnswers }
    quizId: null,
    quizTitle: null,
    category: null,
    topics: [], // array of category ID strings
    selectedQuestions: [], // optional curated question IDs
    customQuestions: [], // admin-authored questions attached directly to this quiz
    difficulty: "mixed",
    questionCount: 10,
    timeLimit: DEFAULT_TIME_LIMIT_SEC,
    questions: [],
    currentQuestionIndex: -1,
    answeredThisQuestion: new Set(),
    questionTimeout: null,
    status: "lobby", // lobby | in-progress | finished
  };
}

function roomSummary(room) {
  return {
    roomCode: room.roomCode,
    hostUserId: room.hostUserId,
    quizId: room.quizId,
    quizTitle: room.quizTitle,
    status: room.status,
    category: room.category,
    topics: room.topics,
    difficulty: room.difficulty,
    questionCount: room.questionCount,
    timeLimit: room.timeLimit,
    players: Array.from(room.players.values()).map((p) => ({
      userId: p.userId,
      username: p.username,
      score: p.score,
    })),
  };
}

function getActiveRoomSummary(roomCode) {
  const room = rooms.get(roomCode?.toUpperCase());
  return room ? roomSummary(room) : null;
}

async function hydrateRoomFromQuiz(code) {
  const quiz = await Quiz.findOne({ roomCode: code, status: { $in: ["open", "live"] } });
  if (!quiz) return null;

  const room = createRoomState({
    roomCode: quiz.roomCode,
    hostSocketId: null,
    hostUser: { id: quiz.createdBy.toString() },
  });
  room.quizId = quiz._id.toString();
  room.quizTitle = quiz.title;
  room.topics = (quiz.topics || []).map((t) => t.toString());
  room.category = room.topics.length === 1 ? room.topics[0] : null;
  room.selectedQuestions = (quiz.selectedQuestions || []).map((q) => q.toString());
  room.customQuestions = (quiz.customQuestions || []).map((q) => ({
    text: q.text,
    options: q.options,
    correctAnswerIndex: q.correctAnswerIndex,
    difficulty: q.difficulty || "medium",
    points: q.points || 20,
  }));
  room.difficulty = quiz.difficulty || "mixed";
  room.questionCount =
    room.customQuestions.length > 0
      ? room.customQuestions.length
      : quiz.questionCount || 10;
  room.timeLimit = quiz.timeLimit || DEFAULT_TIME_LIMIT_SEC;
  rooms.set(quiz.roomCode, room);
  return room;
}

function attachGameSocket(io) {
  // Socket auth middleware: every connecting client must present a valid JWT.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const decoded = verifySocketToken(token);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error("Authentication error: invalid or missing token"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("room:create", async ({ categoryId, topics, difficulty, questionCount, timeLimit, title }, callback) => {
      try {
        const hostUser = await User.findById(socket.userId);
        if (!hostUser) return callback?.({ error: "User not found" });

        let roomCode = generateRoomCode();
        while (rooms.has(roomCode)) roomCode = generateRoomCode();

        const room = createRoomState({ roomCode, hostSocketId: socket.id, hostUser });
        const topicList = Array.isArray(topics) && topics.length > 0
          ? topics.filter(Boolean)
          : categoryId
            ? [categoryId]
            : [];

        room.topics = topicList;
        room.category = topicList.length === 1 ? topicList[0] : null;
        room.quizTitle = title?.trim() || null;
        room.difficulty = difficulty || "mixed";
        room.questionCount = Math.min(Math.max(parseInt(questionCount, 10) || 10, 3), 25);
        room.timeLimit = Math.min(
          Math.max(parseInt(timeLimit, 10) || DEFAULT_TIME_LIMIT_SEC, MIN_TIME_LIMIT_SEC),
          MAX_TIME_LIMIT_SEC
        );
        room.players.set(socket.id, {
          userId: hostUser._id.toString(),
          username: hostUser.username,
          score: 0,
          correctAnswers: 0,
          wrongAnswers: 0,
        });

        rooms.set(roomCode, room);
        socket.join(roomCode);
        socket.data.roomCode = roomCode;

        callback?.({ roomCode, room: roomSummary(room) });
      } catch (err) {
        callback?.({ error: "Failed to create room" });
      }
    });

    socket.on("room:join", async ({ roomCode }, callback) => {
      try {
        const code = roomCode?.trim().toUpperCase();
        if (!code) return callback?.({ error: "Room code is required" });

        let room = rooms.get(code);
        if (!room) {
          room = await hydrateRoomFromQuiz(code);
        }
        if (!room) return callback?.({ error: "Room not found" });
        if (room.status !== "lobby") return callback?.({ error: "Game already started" });

        const user = await User.findById(socket.userId);
        if (!user) return callback?.({ error: "User not found" });

        const userIdStr = user._id.toString();

        // Remove any stale socket entry for this same user if they refreshed or rejoined
        for (const [existingSid, existingPlayer] of room.players.entries()) {
          if (existingPlayer.userId === userIdStr && existingSid !== socket.id) {
            room.players.delete(existingSid);
          }
        }

        // If this user is the room host (or an admin joining an arranged quiz with no active host socket), bind hostSocketId
        if (room.hostUserId === userIdStr || (!room.hostSocketId && user.role === "admin")) {
          room.hostSocketId = socket.id;
          room.hostUserId = userIdStr;
        }

        room.players.set(socket.id, {
          userId: userIdStr,
          username: user.username,
          score: 0,
          correctAnswers: 0,
          wrongAnswers: 0,
        });

        socket.join(room.roomCode);
        socket.data.roomCode = room.roomCode;

        io.to(room.roomCode).emit("room:playerJoined", { username: user.username });
        io.to(room.roomCode).emit("room:update", roomSummary(room));
        callback?.({ room: roomSummary(room) });
      } catch (err) {
        callback?.({ error: "Failed to join room" });
      }
    });

    socket.on("room:start", async (_, callback) => {
      try {
        const roomCode = socket.data.roomCode;
        const room = rooms.get(roomCode);
        if (!room) return callback?.({ error: "Room not found" });
        if (room.hostSocketId !== socket.id && room.hostUserId !== socket.userId) {
          return callback?.({ error: "Only the host can start the game" });
        }
        if (room.players.size < 1) return callback?.({ error: "Need at least 1 player to start" });

        // If this room belongs to an arranged Quiz, pull latest edits (e.g. edited customQuestions/timeLimit) right before starting
        if (room.quizId) {
          const latestQuiz = await Quiz.findById(room.quizId).lean();
          if (latestQuiz) {
            room.quizTitle = latestQuiz.title;
            room.topics = (latestQuiz.topics || []).map((t) => t.toString());
            room.selectedQuestions = (latestQuiz.selectedQuestions || []).map((q) => q.toString());
            room.customQuestions = (latestQuiz.customQuestions || []).map((q) => ({
              text: q.text,
              options: q.options,
              correctAnswerIndex: q.correctAnswerIndex,
              difficulty: q.difficulty || "medium",
              points: q.points || 20,
            }));
            room.difficulty = latestQuiz.difficulty || room.difficulty;
            room.timeLimit = latestQuiz.timeLimit || room.timeLimit;
            room.questionCount =
              room.customQuestions.length > 0
                ? room.customQuestions.length
                : latestQuiz.questionCount || room.questionCount;
          }
        }

        let questions = [];
        if (room.customQuestions && room.customQuestions.length > 0) {
          questions = room.customQuestions;
        } else if (room.selectedQuestions && room.selectedQuestions.length > 0) {
          const objectIds = room.selectedQuestions.map((id) => new mongoose.Types.ObjectId(id));
          const found = await Question.find({ _id: { $in: objectIds } }).lean();
          const byId = new Map(found.map((q) => [q._id.toString(), q]));
          questions = room.selectedQuestions.map((id) => byId.get(id)).filter(Boolean);
        } else {
          const filter = {};
          if (room.difficulty && room.difficulty !== "mixed") {
            filter.difficulty = room.difficulty;
          }
          if (room.topics && room.topics.length > 0) {
            filter.category = { $in: room.topics.map((id) => new mongoose.Types.ObjectId(id)) };
          } else if (room.category) {
            filter.category = new mongoose.Types.ObjectId(room.category);
          }

          questions = await Question.aggregate([
            { $match: filter },
            { $sample: { size: room.questionCount } },
          ]);
        }

        if (questions.length === 0) {
          return callback?.({ error: "No questions available for this topic/difficulty" });
        }

        room.questions = questions;
        room.status = "in-progress";
        room.currentQuestionIndex = -1;

        if (room.quizId) {
          await Quiz.findByIdAndUpdate(room.quizId, { status: "live" }).catch(() => {});
        }

        callback?.({ started: true });
        sendNextQuestion(io, room);
      } catch (err) {
        callback?.({ error: "Failed to start game" });
      }
    });

    socket.on("answer:submit", ({ questionIndex, answerIndex, timeTakenMs }, callback) => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      if (!room || room.status !== "in-progress") return callback?.({ error: "No active game" });
      if (questionIndex !== room.currentQuestionIndex) return callback?.({ error: "Question already closed" });

      const player = room.players.get(socket.id);
      if (!player) return callback?.({ error: "Not a player in this room" });
      if (room.answeredThisQuestion.has(socket.id)) return callback?.({ error: "Already answered" });

      room.answeredThisQuestion.add(socket.id);

      const question = room.questions[questionIndex];
      const isCorrect = answerIndex === question.correctAnswerIndex;

      let pointsEarned = 0;
      if (isCorrect) {
        const speedFactor = Math.max(0, 1 - timeTakenMs / (room.timeLimit * 1000));
        pointsEarned = Math.round(question.points * (1 + speedFactor * 0.5));
        player.score += pointsEarned;
        player.correctAnswers += 1;
      } else {
        player.wrongAnswers += 1;
      }

      callback?.({
        correct: isCorrect,
        correctAnswerIndex: question.correctAnswerIndex,
        pointsEarned,
        totalScore: player.score,
      });

      io.to(roomCode).emit("game:scoreboard", {
        players: Array.from(room.players.values())
          .map((p) => ({ username: p.username, score: p.score }))
          .sort((a, b) => b.score - a.score),
      });

      // If everyone has answered, move on immediately instead of waiting out the timer.
      if (room.answeredThisQuestion.size >= room.players.size) {
        clearTimeout(room.questionTimeout);
        sendNextQuestion(io, room);
      }
    });

    socket.on("chat:message", ({ message }) => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      const player = room?.players.get(socket.id);
      if (!room || !player || !message?.trim()) return;
      io.to(roomCode).emit("chat:message", {
        username: player.username,
        message: message.trim().slice(0, 300),
        at: Date.now(),
      });
    });

    socket.on("disconnect", () => {
      const roomCode = socket.data.roomCode;
      const room = rooms.get(roomCode);
      if (!room) return;

      const leavingPlayer = room.players.get(socket.id);
      room.players.delete(socket.id);
      io.to(roomCode).emit("room:playerLeft", { username: leavingPlayer?.username });

      if (room.players.size === 0) {
        clearTimeout(room.questionTimeout);
        rooms.delete(roomCode);
      } else {
        // Hand off host duties if the host disconnected mid-lobby.
        if (room.hostSocketId === socket.id) {
          const [nextHostSocketId, nextHostPlayer] = room.players.entries().next().value;
          room.hostSocketId = nextHostSocketId;
          room.hostUserId = nextHostPlayer.userId;
        }
        io.to(roomCode).emit("room:update", roomSummary(room));
      }
    });
  });
}

function sendNextQuestion(io, room) {
  room.currentQuestionIndex += 1;
  room.answeredThisQuestion.clear();

  if (room.currentQuestionIndex >= room.questions.length) {
    return endGame(io, room);
  }

  const question = room.questions[room.currentQuestionIndex];
  const endsAt = Date.now() + room.timeLimit * 1000;

  // Never send correctAnswerIndex to clients while the question is live.
  io.to(room.roomCode).emit("game:question", {
    index: room.currentQuestionIndex,
    totalQuestions: room.questions.length,
    text: question.text,
    options: question.options,
    difficulty: question.difficulty,
    points: question.points,
    timeLimit: room.timeLimit,
    endsAt,
  });

  room.questionTimeout = setTimeout(() => {
    io.to(room.roomCode).emit("game:timeUp", {
      index: room.currentQuestionIndex,
      correctAnswerIndex: question.correctAnswerIndex,
    });
    sendNextQuestion(io, room);
  }, room.timeLimit * 1000);
}

async function endGame(io, room) {
  room.status = "finished";
  clearTimeout(room.questionTimeout);

  const results = Array.from(room.players.values()).sort((a, b) => b.score - a.score);
  const winner = results[0];

  io.to(room.roomCode).emit("game:over", {
    leaderboard: results.map((p, i) => ({ rank: i + 1, ...p })),
    winner: winner ? { username: winner.username, score: winner.score } : null,
  });

  try {
    let categoryName = "Mixed";
    if (room.topics && room.topics.length > 0) {
      const cats = await Category.find({ _id: { $in: room.topics } }).select("name");
      if (cats.length > 0) categoryName = cats.map((c) => c.name).join(", ");
    } else if (room.category) {
      const cat = await Category.findById(room.category);
      categoryName = cat?.name || "Unknown";
    }

    await Match.create({
      roomCode: room.roomCode,
      category: room.category || (room.topics?.[0] ?? undefined),
      categoryName,
      difficulty: room.difficulty,
      questionCount: room.questions.length,
      players: results.map((p) => ({
        user: p.userId,
        username: p.username,
        score: p.score,
        correctAnswers: p.correctAnswers,
        wrongAnswers: p.wrongAnswers,
      })),
      winner: winner?.userId,
      winnerUsername: winner?.username,
    });

    if (room.quizId) {
      await Quiz.findByIdAndUpdate(room.quizId, { status: "ended" }).catch(() => {});
    }

    await Promise.all(
      results.map((p, i) =>
        User.findByIdAndUpdate(p.userId, {
          $inc: {
            "stats.totalGames": 1,
            "stats.wins": i === 0 ? 1 : 0,
            "stats.losses": i === 0 ? 0 : 1,
            "stats.totalScore": p.score,
            "stats.correctAnswers": p.correctAnswers,
            "stats.totalAnswers": p.correctAnswers + p.wrongAnswers,
          },
          $max: { "stats.highestScore": p.score },
        })
      )
    );
  } catch (err) {
    console.error("Failed to persist match results:", err.message);
  }

  // Clean up the finished room after a grace period so late "game:over" listeners still get it.
  setTimeout(() => rooms.delete(room.roomCode), 60_000);
}

attachGameSocket.getActiveRoomSummary = getActiveRoomSummary;
module.exports = attachGameSocket;
