# TriviaClash — Real-Time Multiplayer Trivia Game

A production-style rewrite of a simple in-memory Socket.IO trivia game into a full
MERN stack application: **MongoDB, Express, React, Node.js**, with JWT authentication,
an admin dashboard, and a synced real-time game engine.

> **Scope note:** This build focuses on the core resume-worthy foundation — auth,
> database, real-time gameplay, leaderboard, match history, and an admin dashboard.
> Chat, achievements, avatar uploads (Cloudinary), and email (verification / password
> reset) were intentionally left out of this pass so the core is solid; see
> "Extending this project" below for how to add them back in.

---

## 1. What's included

- **Auth**: register/login, JWT, bcrypt password hashing, protected routes, profile page
- **MongoDB + Mongoose**: Users, Categories, Questions, Match history
- **Real-time gameplay (Socket.IO)**: room codes, category + difficulty selection,
  synced countdown timer (15–30s), live scoreboard, automatic match persistence
- **Global leaderboard** (rank, score, games played, wins, win %)
- **Match history** per user
- **Player dashboard** (games, wins/losses, average/highest score, accuracy)
- **Admin dashboard**: manage questions, categories, users; platform analytics
  (Chart.js: questions by category, matches per day, top players)
- **Security**: Helmet, CORS, rate limiting, express-validator input validation,
  centralized error handling
- **Responsive Tailwind UI** with dark mode

## 2. What's NOT included (by design, for this pass)

- Real-time lobby/in-game chat
- Achievements/badges system
- Avatar upload via Cloudinary
- Email verification / forgot-password via Nodemailer
- Toast notification library (basic inline alerts are used instead)
- Actual live deployment (instructions are provided, but you'll need your own
  MongoDB Atlas, Vercel, and Render accounts)

These were the "nice to have" items explicitly deprioritized to keep the core
implementation complete and correct rather than partially building everything.
See the bottom of this README for guidance on adding them later.

---

## 3. Project structure

```
trivia-app/
├── backend/
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # Route handlers (auth, questions, categories, users, admin, leaderboard, matches)
│   ├── middleware/                # auth (JWT), admin role check, error handler, validation
│   ├── models/                   # User, Category, Question, Match (Mongoose schemas)
│   ├── routes/                   # Express routers per resource
│   ├── sockets/gameSocket.js     # Core real-time game engine
│   ├── seed/seedQuestions.js     # Seeds categories + migrates legacy questions.json + creates admin
│   ├── utils/                    # JWT signing, room code generator
│   └── server.js                 # App entry point
└── frontend/
    ├── src/
    │   ├── components/           # Navbar, Timer, QuestionCard, Scoreboard, route guards, Loader
    │   ├── context/               # AuthContext, SocketContext
    │   ├── hooks/                 # useAuth, useSocket
    │   ├── pages/                 # Login, Register, Dashboard, CreateRoom, JoinRoom, GameRoom,
    │   │                          # Leaderboard, MatchHistory, Profile, admin/*
    │   └── services/              # axios API clients (auth, game, admin)
    └── index.html / vite.config.js / tailwind.config.js
```

---

## 4. Local setup

### Prerequisites
- Node.js 18+
- A MongoDB instance — either a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register)
  cluster (recommended) or a local `mongod`

### Backend

```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI to your Atlas connection string, and set a real JWT_SECRET
npm install
npm run seed   # creates categories, migrates legacy questions, creates an admin user
npm run dev    # starts on http://localhost:5000
```

The seed script prints a default admin login:
```
email: admin@trivia.local
password: Admin@123
```
**Change this password immediately** by logging in and using the profile screen,
or by updating it directly in the database.

### Frontend

```bash
cd frontend
cp .env.example .env
# defaults already point at http://localhost:5000, edit if your backend runs elsewhere
npm install
npm run dev    # starts on http://localhost:5173
```

Open `http://localhost:5173`, register an account, and either:
- **Host a Game** → pick category/difficulty/question count/timer → share the room code, or
- **Join with Room Code** → enter a code a friend shared with you.

To use the admin dashboard, log in with the seeded admin account (or promote your
own account to `admin` via `ManageUsers` using the seeded admin first).

---

## 5. REST API reference

Base URL: `/api`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a new user |
| POST | `/auth/login` | Public | Login, returns JWT |
| GET | `/auth/me` | Private | Get current user |
| POST | `/auth/logout` | Private | Logout (client discards token) |
| GET | `/categories` | Public | List categories |
| POST | `/categories` | Admin | Create category |
| PUT | `/categories/:id` | Admin | Update category |
| DELETE | `/categories/:id` | Admin | Delete category (blocked if in use) |
| GET | `/questions` | Admin | List questions (optionally `?category=&difficulty=`) |
| GET | `/questions/:id` | Admin | Get one question |
| POST | `/questions` | Admin | Create question |
| PUT | `/questions/:id` | Admin | Update question |
| DELETE | `/questions/:id` | Admin | Delete question |
| GET | `/users/dashboard` | Private | Own stats + recent matches |
| PUT | `/users/profile` | Private | Update username/avatar |
| GET | `/leaderboard?limit=50` | Public | Global leaderboard |
| GET | `/matches/history` | Private | Own match history |
| GET | `/matches/:id` | Private | Match detail |
| GET | `/admin/stats` | Admin | Platform-wide analytics |
| GET | `/admin/users` | Admin | List all users |
| PUT | `/admin/users/:id/role` | Admin | Promote/demote a user |
| DELETE | `/admin/users/:id` | Admin | Delete a user |

Auth: send `Authorization: Bearer <token>` for all Private/Admin routes.

**Note:** questions are never exposed to players with their `correctAnswerIndex`
over REST. Gameplay questions are delivered exclusively through Socket.IO, and
the correct answer is only revealed after the player answers or time runs out.

---

## 6. Socket.IO event reference

Connect with `io(SOCKET_URL, { auth: { token: <jwt> } })`.

### Client → Server
| Event | Payload | Description |
|---|---|---|
| `room:create` | `{ categoryId, difficulty, questionCount, timeLimit }` | Host creates a room, gets back a room code |
| `room:join` | `{ roomCode }` | Join an existing lobby |
| `room:start` | — | Host starts the game (fetches a random question set) |
| `answer:submit` | `{ questionIndex, answerIndex, timeTakenMs }` | Submit an answer to the current question |
| `chat:message` | `{ message }` | (Wired server-side; no chat UI included in this pass) |

### Server → Client
| Event | Payload | Description |
|---|---|---|
| `room:update` | room summary | Player list / host / settings changed |
| `room:playerJoined` / `room:playerLeft` | `{ username }` | Lobby presence changes |
| `game:question` | `{ index, totalQuestions, text, options, difficulty, points, timeLimit, endsAt }` | New question (no correct answer included) |
| `game:timeUp` | `{ index, correctAnswerIndex }` | Time expired for the current question |
| `game:scoreboard` | `{ players: [{ username, score }] }` | Live score update after each answer |
| `game:over` | `{ leaderboard, winner }` | Final results; match is persisted to MongoDB at this point |

Timers are **server-authoritative**: the server sends an `endsAt` epoch timestamp,
and each client independently renders a countdown from it, so all players see a
synced timer regardless of network latency.

---

## 7. Database schema (Mongoose models)

- **User**: `username, email, password (hashed), role (player|admin), avatar, stats { totalGames, wins, losses, totalScore, highestScore, correctAnswers, totalAnswers }` (+ virtuals `winPercentage`, `accuracy`)
- **Category**: `name, slug, description`
- **Question**: `category (ref), text, options[], correctAnswerIndex, difficulty (easy|medium|hard), points, createdBy`
- **Match**: `roomCode, category (ref), categoryName, difficulty, questionCount, players[{ user, username, score, correctAnswers, wrongAnswers }], winner, winnerUsername, playedAt`

---

## 8. Deployment guide

### MongoDB Atlas
1. Create a free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas/register).
2. Add a database user and allow network access (0.0.0.0/0 for simplicity, or your specific IPs).
3. Copy the connection string into `backend/.env` as `MONGO_URI`.

### Backend on Render
1. Push `backend/` to a GitHub repo (or the `backend` folder of this repo).
2. On [render.com](https://render.com), create a new **Web Service** pointed at that repo.
3. Build command: `npm install` — Start command: `npm start`.
4. Add environment variables from `.env.example` (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, etc.) in Render's dashboard.
5. Once deployed, note the Render URL (e.g. `https://your-app.onrender.com`).

### Frontend on Vercel
1. Push `frontend/` to a GitHub repo.
2. On [vercel.com](https://vercel.com), import the repo, framework preset **Vite**.
3. Add environment variables `VITE_API_URL` and `VITE_SOCKET_URL` pointing at your Render backend URL.
4. Deploy. Update the backend's `CLIENT_URL` env var to match your Vercel URL so CORS allows it.

### Seeding production data
After the backend is deployed and connected to Atlas, run the seed script once
(locally, pointed at the Atlas `MONGO_URI`, or via a Render shell):
```bash
npm run seed
```

---

## 9. Security checklist implemented

- JWT auth with bcrypt password hashing (10 salt rounds)
- Helmet for HTTP security headers
- CORS restricted to `CLIENT_URL`
- Rate limiting (general API + stricter limit on `/auth`)
- express-validator input validation on register/login/category/question routes
- Centralized error handler (no stack traces leaked in production)
- Environment variables for all secrets (`.env`, never committed — see `.env.example`)
- Socket.IO connections require a valid JWT before any room/game event is accepted

---

## 10. Extending this project

Ideas for adding back the deprioritized features, roughly in order of effort:

- **Chat**: the `chat:message` socket event is already wired server-side — add a
  chat panel component in `GameRoom.jsx` that emits/listens to it.
- **Achievements**: add an `achievements: [String]` array to the `User` model,
  check thresholds in `sockets/gameSocket.js` `endGame()`, and emit a `game:achievement` event.
- **Avatars (Cloudinary)**: add `multer` + `cloudinary` npm packages, an upload
  endpoint under `/api/users/avatar`, and a file input on the Profile page.
- **Email (Nodemailer)**: add `emailVerified: Boolean` and `resetToken` fields to
  `User`, plus `/api/auth/forgot-password` and `/api/auth/reset-password` routes.
- **Toast notifications**: drop in a lightweight library like `react-hot-toast`
  and fire toasts from the existing socket event handlers in `GameRoom.jsx`.

---

## 11. Original project credit

This app builds on and preserves the original functionality of a simpler
in-memory Socket.IO trivia game (room creation, simultaneous questions, real-time
scoring, final leaderboard) — now backed by MongoDB and rearchitected as a full
MERN stack application.
