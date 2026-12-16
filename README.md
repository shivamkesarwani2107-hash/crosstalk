# CrossTalk — React client

CrossTalk is a one-to-one real-time messaging web application. The React frontend lives in this repository; the Node/Express API is maintained separately in [crosstalk-backend](https://github.com/shivamkesarwani2107-hash/crosstalk-backend).

## Stack

- Frontend: React, CSS, Fetch API, Socket.IO Client
- Backend: Node.js, Express, Mongoose, Socket.IO
- Database: MongoDB
- Authentication: bcrypt password hashing and JWT in an HTTP-only cookie

## Local setup

### 1. Frontend

From this repository root:

```bash
npm install
```

Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`) and set:

```env
REACT_APP_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm start
```

Open http://localhost:3000.

### 2. Backend

Clone the API repository in a separate folder:

```bash
git clone https://github.com/shivamkesarwani2107-hash/crosstalk-backend.git
cd crosstalk-backend
npm install
```

Copy `.env.example` to `.env` and set your MongoDB connection string and a strong private JWT secret:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/crosstalk
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:3000
```

Start the API:

```bash
npm run dev
```

Health check: http://localhost:5000/api/health

Never commit `.env` files or share database credentials/JWT secrets.

## How the application works

1. React sends HTTP requests through `src/api.js` with `credentials: "include"`.
2. Express handles signup/login and creates an HTTP-only JWT cookie.
3. Private REST routes run `requireAuth`, verify the JWT, and load the current user from MongoDB.
4. Controllers use Mongoose models to read/write users, conversations and messages.
5. Socket.IO authenticates the same cookie, validates conversation membership, and joins private conversation rooms.
6. A sent text message is saved to MongoDB first. The server then broadcasts the persisted message to the conversation room.
7. The frontend updates the open conversation and conversation preview from Socket.IO events.

## Current feature scope

Implemented: account signup/login/logout, session restore, user search, direct one-to-one conversations, message history, read marking, real-time text messages, typing indicators and basic online presence.

Not implemented: group chats, media/file uploads, message editing/deletion, push notifications, end-to-end encryption, durable delivery guarantees, production deployment and horizontal Socket.IO scaling. The current app is not end-to-end encrypted.

## Useful interview explanation

- REST is used for operations that need a request/response lifecycle: authentication, user search, conversation creation and message history.
- MongoDB is the source of truth; messages are persisted as documents linked to a conversation and sender.
- Socket.IO provides low-latency real-time delivery, not permanent storage.
- JWT is stored in an HTTP-only cookie so frontend JavaScript cannot read it directly.
- Every private route and socket room join checks the authenticated user's identity/membership.

## Before production

Use HTTPS and secure cookie configuration, strict production CORS origins, integration/browser tests, monitoring, database backups, abuse controls and a shared Socket.IO adapter before running multiple server instances.
