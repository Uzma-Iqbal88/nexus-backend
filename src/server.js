import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import { createServer } from "http";
import morgan from "morgan";
import path from "path";
import { Server } from "socket.io";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import documentRoutes from "./routes/documents.js";
import meetingRoutes from "./routes/meetings.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import userRoutes from "./routes/users.js";

import Stripe from "stripe";
import collaborationRoutes from "./routes/collaborations.js";



dotenv.config();
const app = express();

// Core middleware
app.use(helmet());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "1mb" }));
if (process.env.NODE_ENV !== "production") app.use(morgan("dev"));

// Health check
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ✅ Static uploads serve
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/collaborations", collaborationRoutes);

// Global error fallback
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Unexpected error" });
});

const PORT = process.env.PORT || 5000;

// create HTTP server
const httpServer = createServer(app);

//strip
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY); 


// setup socket.io
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:5173", "https://nexus-iota-five.vercel.app"],
    methods: ["GET", "POST"],
    credentials: true,
  },
});


// ✅ socket.io signaling + chat
io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);

  socket.on("join-room", (roomId) => {
    socket.join(roomId);
    console.log(`📌 User ${socket.id} joined room ${roomId}`);
    socket.to(roomId).emit("peer-joined", { peerId: socket.id });
  });

  socket.on("webrtc-offer", ({ roomId, sdp }) => {
    console.log(`📡 Offer from ${socket.id} → room ${roomId}`);
    socket.to(roomId).emit("webrtc-offer", { from: socket.id, sdp });
  });

  socket.on("webrtc-answer", ({ roomId, sdp }) => {
    console.log(`📡 Answer from ${socket.id} → room ${roomId}`);
    socket.to(roomId).emit("webrtc-answer", { from: socket.id, sdp });
  });

  socket.on("webrtc-ice-candidate", ({ roomId, candidate }) => {
    console.log(`❄️ ICE candidate from ${socket.id} → room ${roomId}`);
    socket.to(roomId).emit("webrtc-ice-candidate", { from: socket.id, candidate });
  });

  // ✅ Chat messages (broadcast to all including sender)
  socket.on("chat-message", ({ roomId, user, text }) => {
    console.log(`💬 Message in room ${roomId} from ${user}: ${text}`);
    io.to(roomId).emit("chat-message", { user, text });
  });

  socket.on("leave-room", (roomId) => {
  socket.leave(roomId);
  console.log(`👋 User ${socket.id} left room ${roomId}`);
});


  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

// connect DB and start server
connectDB(process.env.MONGO_URI).then(() => {
  httpServer.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
});
