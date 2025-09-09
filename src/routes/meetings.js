import express from "express";
import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";
import auth from "../middleware/auth.js";
import Meeting from "../models/Meeting.js";

const router = express.Router();

// Create a meeting
router.post("/", auth, async (req, res) => {
  try {
    const { participant, title, time } = req.body;

    if (!participant || !title || !time) {
      return res.status(400).json({ message: "participant, title and time are required" });
    }

    const when = new Date(time);
    if (isNaN(when.getTime())) {
      return res.status(400).json({ message: "Invalid time" });
    }

    const now = new Date();
    if (when < now) {
      return res.status(400).json({ message: "Cannot schedule meeting in the past" });
    }

    const conflict = await Meeting.findOne({
      time: when,
      status: { $ne: "rejected" },
      $or: [
        { participant: new mongoose.Types.ObjectId(participant) },
        { organizer: new mongoose.Types.ObjectId(req.user.id) }
      ],
    });

    if (conflict) {
      return res.status(400).json({ message: "Meeting conflict detected" });
    }

    const meeting = await Meeting.create({
      organizer: new mongoose.Types.ObjectId(req.user.id),
      participant: new mongoose.Types.ObjectId(participant),
      title,
      time: when,
      roomId: uuidv4(),
    });

    res.status(201).json({
      id: meeting._id.toString(),
      organizer: meeting.organizer.toString(),
      participant: meeting.participant.toString(),
      title: meeting.title,
      time: meeting.time,
      status: meeting.status,
      roomId: meeting.roomId,
      createdAt: meeting.createdAt,
    });
  } catch (err) {
    console.error("Create meeting error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get my meetings
router.get("/", auth, async (req, res) => {
  try {
    console.log("➡️ req.user.id:", req.user.id);

    const query = {
      $or: [
        { organizer: new mongoose.Types.ObjectId(req.user.id) },
        { participant: new mongoose.Types.ObjectId(req.user.id) }
      ],
    };

    console.log("➡️ Meeting query:", query);

    const meetings = await Meeting.find(query)
      .populate("organizer participant", "name email role")
      .sort({ time: 1 });

    console.log("➡️ Found meetings:", meetings);

    const formatted = meetings.map((m) => ({
      id: m._id.toString(),
      organizer: m.organizer
        ? {
            id: m.organizer._id.toString(),
            name: m.organizer.name,
            email: m.organizer.email,
            role: m.organizer.role,
          }
        : null,
      participant: m.participant
        ? {
            id: m.participant._id.toString(),
            name: m.participant.name,
            email: m.participant.email,
            role: m.participant.role,
          }
        : null,
      title: m.title,
      time: m.time,
      status: m.status,
      roomId: m.roomId,
      createdAt: m.createdAt,
    }));

    res.json(formatted);
  } catch (err) {
    console.error("Get meetings error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Update status (accept/reject)
router.put("/:id", auth, async (req, res) => {
  try {
    const { status } = req.body;

    // allow only specific statuses
    if (!["accepted", "rejected", "pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    // ✅ only participant can accept/reject
    if (meeting.participant.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    meeting.status = status;
    await meeting.save();

    await meeting.populate("organizer participant", "name email role");

    res.json({
      id: meeting._id.toString(),
      organizer: meeting.organizer
        ? {
            id: meeting.organizer._id.toString(),
            name: meeting.organizer.name,
            email: meeting.organizer.email,
            role: meeting.organizer.role,
          }
        : null,
      participant: meeting.participant
        ? {
            id: meeting.participant._id.toString(),
            name: meeting.participant.name,
            email: meeting.participant.email,
            role: meeting.participant.role,
          }
        : null,
      title: meeting.title,
      time: meeting.time,
      status: meeting.status,
      roomId: meeting.roomId,
      createdAt: meeting.createdAt,
    });
  } catch (err) {
    console.error("Update meeting status error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Check if meeting can be joined
router.get("/:id/can-join", auth, async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      return res.status(404).json({ message: "Meeting not found" });
    }

    const now = new Date();
    const canJoin = new Date(meeting.time) <= now && meeting.status === "accepted";

    res.json({ canJoin });
  } catch (err) {
    console.error("Can-join check error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


export default router;
