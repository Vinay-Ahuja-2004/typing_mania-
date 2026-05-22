import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import { paragraphs } from "./paragraphs.js";
import { Score } from "./models/Score.js";

const app = express();
const httpServer = createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";
const PORT = process.env.PORT || 3001;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());

// ── Socket.IO ─────────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: { origin: CLIENT_URL, methods: ["GET", "POST"] },
});

// ── In-memory game state ──────────────────────────────────────────────────────
const waitingPlayers = []; // queue of sockets waiting for a match
const rooms = new Map();   // roomId → { players, paragraph, startTime, finished }

function getRandomParagraph() {
  return paragraphs[Math.floor(Math.random() * paragraphs.length)];
}

function calcWpm(typed, startTime) {
  const minutes = (Date.now() - startTime) / 60000;
  const words = typed.trim().split(/\s+/).length;
  return minutes > 0 ? Math.round(words / minutes) : 0;
}

function calcAccuracy(typed, original) {
  if (!typed.length) return 100;
  let correct = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === original[i]) correct++;
  }
  return Math.round((correct / typed.length) * 100);
}

// ── Socket events ─────────────────────────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(`[+] Connected: ${socket.id}`);

  // ── Matchmaking ──────────────────────────────────────────────────────────
  socket.on("find_match", ({ playerName }) => {
    socket.data.playerName = playerName || "Anonymous";

    if (waitingPlayers.length > 0) {
      const opponent = waitingPlayers.shift();
      const roomId = `room_${Date.now()}`;
      const paragraph = getRandomParagraph();

      // Store room
      rooms.set(roomId, {
        players: [
          { id: opponent.id, name: opponent.data.playerName, progress: 0, wpm: 0, finished: false },
          { id: socket.id, name: socket.data.playerName, progress: 0, wpm: 0, finished: false },
        ],
        paragraph,
        startTime: null,
        finishedCount: 0,
      });

      opponent.join(roomId);
      socket.join(roomId);

      socket.data.roomId = roomId;
      opponent.data.roomId = roomId;

      io.to(roomId).emit("match_found", {
        roomId,
        paragraph,
        players: rooms.get(roomId).players,
      });

      // Countdown then start
      let count = 3;
      const countdown = setInterval(() => {
        io.to(roomId).emit("countdown", { count });
        if (count === 0) {
          clearInterval(countdown);
          const room = rooms.get(roomId);
          if (room) room.startTime = Date.now();
          io.to(roomId).emit("game_start");
        }
        count--;
      }, 1000);
    } else {
      waitingPlayers.push(socket);
      socket.emit("waiting");
    }
  });

  // ── Typing progress ──────────────────────────────────────────────────────
  socket.on("typing_update", ({ typed }) => {
    const roomId = socket.data.roomId;
    const room = rooms.get(roomId);
    if (!room) return;

    const player = room.players.find((p) => p.id === socket.id);
    if (!player || player.finished) return;

    const progress = Math.min(
      Math.round((typed.length / room.paragraph.length) * 100),
      100
    );
    const wpm = calcWpm(typed, room.startTime);
    const accuracy = calcAccuracy(typed, room.paragraph);

    player.progress = progress;
    player.wpm = wpm;
    player.accuracy = accuracy;

    io.to(roomId).emit("progress_update", {
      playerId: socket.id,
      progress,
      wpm,
      accuracy,
    });

    // Check finish
    if (typed === room.paragraph && !player.finished) {
      player.finished = true;
      room.finishedCount++;

      const isWinner = room.finishedCount === 1;
      socket.emit("player_finished", { isWinner, wpm, accuracy });
      socket
        .to(roomId)
        .emit("opponent_finished", { isWinner: !isWinner, wpm, accuracy });

      // Save score to DB (non-blocking)
      Score.create({
        playerName: player.name,
        wpm,
        accuracy,
        paragraph: room.paragraph,
      }).catch(() => {});

      if (room.finishedCount === 2) {
        rooms.delete(roomId);
      }
    }
  });

  // ── Restart request ──────────────────────────────────────────────────────
  socket.on("request_restart", () => {
    const roomId = socket.data.roomId;
    socket.to(roomId).emit("restart_requested", { by: socket.data.playerName });
  });

  socket.on("accept_restart", () => {
    const roomId = socket.data.roomId;
    const paragraph = getRandomParagraph();

    rooms.set(roomId, {
      ...rooms.get(roomId),
      paragraph,
      startTime: null,
      finishedCount: 0,
      players: rooms.get(roomId)?.players.map((p) => ({
        ...p,
        progress: 0,
        wpm: 0,
        finished: false,
      })) || [],
    });

    io.to(roomId).emit("game_restart", { paragraph });

    let count = 3;
    const countdown = setInterval(() => {
      io.to(roomId).emit("countdown", { count });
      if (count === 0) {
        clearInterval(countdown);
        const room = rooms.get(roomId);
        if (room) room.startTime = Date.now();
        io.to(roomId).emit("game_start");
      }
      count--;
    }, 1000);
  });

  // ── Disconnect ───────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    console.log(`[-] Disconnected: ${socket.id}`);

    // Remove from waiting queue
    const idx = waitingPlayers.indexOf(socket);
    if (idx !== -1) waitingPlayers.splice(idx, 1);

    // Notify room
    const roomId = socket.data.roomId;
    if (roomId) {
      socket.to(roomId).emit("opponent_left");
      rooms.delete(roomId);
    }
  });
});

// ── REST: Leaderboard ─────────────────────────────────────────────────────────
app.get("/api/leaderboard", async (_req, res) => {
  try {
    const scores = await Score.find().sort({ wpm: -1 }).limit(10);
    res.json({ success: true, scores });
  } catch {
    res.json({ success: false, scores: [] });
  }
});

// ── MongoDB connect (optional) ────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(() => console.log("⚠️  MongoDB not available – leaderboard disabled"));

// ── Start ─────────────────────────────────────────────────────────────────────
httpServer.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
