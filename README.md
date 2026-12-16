# CrossTalk

CrossTalk is a real-time one-to-one messaging application built with React, Express, MongoDB and Socket.IO.

## Stack

- Frontend: React (Create React App), CSS, Fetch API
- Backend: Node.js, Express 5, Mongoose
- Database: MongoDB
- Authentication: JWT in an HTTP-only cookie + bcrypt password hashing
- Real-time: Socket.IO (authenticated connections, private conversation rooms, typing and presence)

## Project structure

```
src/                 React application
server/
  src/config/        MongoDB connection
  src/controllers/  Authentication, user search and chat controllers
  src/middleware/   HTTP authentication
  src/models/       User, Conversation and Message schemas
  src/routes/       REST API routes
  src/socket/       Authenticated Socket.IO events
```

## Requirements

- Node.js 20 or later
- MongoDB local instance or MongoDB Atlas database
- npm

## Setup

### 1. Install frontend dependencies

From the repository root:

```bash
npm install
```

This installs the React app and Socket.IO browser client and refreshes the root package lockfile.

### 2. Configure the backend

```bash
cd server
npm install
```

Copy `.env.example` to `.env` and set real values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/crosstalk
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:3000
```

Never commit `.env`, database credentials or production secrets.

Start the API in one terminal:

```bash
npm run dev
```

### 3. Start the frontend

From the repository root, in another terminal:

```bash
npm start
```

Open http://localhost:3000. The frontend uses `http://localhost:5000` by default. Set `REACT_APP_API_URL` in a root `.env` file if the API is hosted elsewhere.

## REST API

All endpoints are prefixed with `/api`. Authenticated routes use the HTTP-only `token` cookie.

| Method | Endpoint | Purpose | Auth |
|---|---|---|---|
| GET | `/health` | API health check | No |
| POST | `/auth/signup` | Create account | No |
| POST | `/auth/login` | Sign in | No |
| GET | `/auth/me` | Current session | Yes |
| POST | `/auth/logout` | End session | Yes |
| GET | `/users/search?q=...` | Search people | Yes |
| GET | `/conversations` | List current user's conversations | Yes |
| POST | `/conversations/:userId` | Create or get a direct conversation | Yes |
| GET | `/conversations/:conversationId/messages` | Load message history | Yes |
| PATCH | `/conversations/:conversationId/read` | Mark incoming messages read | Yes |

## Socket.IO events

The socket connection authenticates with the same HTTP-only session cookie.

Client → server:
- `conversation:join` — join a conversation only after server-side membership validation
- `message:send` — validate and persist a text message, then broadcast it
- `typing:start` / `typing:stop` — update typing state

Server → client:
- `message:new` — a persisted message
- `typing:update` — typing state
- `presence:update` — online/offline state

Messages are stored in MongoDB; Socket.IO is the real-time transport, not the message database.

## Current scope

Implemented: account signup/login/logout, session lookup, user search, direct conversations, paginated message history, read marking, authenticated Socket.IO connections, persisted text messages, typing events and basic online presence.

Not yet implemented: group chats, media/file uploads, message editing/deletion, robust delivered/read receipts, push notifications, end-to-end encryption, production deployment and multi-instance Socket.IO scaling. Do not treat the current app as end-to-end encrypted.

## Production checklist

- Use HTTPS and secure cookie settings.
- Set exact frontend origins in `CLIENT_ORIGIN`.
- Use a strong private `JWT_SECRET` and managed MongoDB credentials.
- Add request rate limits, abuse controls and schema validation.
- Configure a persistent Socket.IO adapter before running multiple server instances.
- Add automated API, authorization and browser tests before public launch.
