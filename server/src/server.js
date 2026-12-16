import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { createServer } from "node:http";
import { Server } from "socket.io";
import app from "./app.js";
import connectDB from "./config/db.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, "../.env") });

const httpServer = createServer(app);
const origins = (process.env.CLIENT_ORIGIN || "http://localhost:3000").split(",").map((x) => x.trim());

const io = new Server(httpServer, {
  cors: { origin: origins, credentials: true, methods: ["GET", "POST"] }
});

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);
  socket.on("disconnect", () => console.log("Socket disconnected:", socket.id));
});

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing from server/.env");
    await connectDB();
    httpServer.listen(PORT, () => console.log(`CrossTalk API listening on port ${PORT}`));
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

start();
export { io };
