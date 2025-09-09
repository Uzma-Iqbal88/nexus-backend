import express from "express";
import { validationResult } from "express-validator";
import auth from "../middleware/auth.js";
import User from "../models/User.js";
import { profileUpdateValidation } from "../utils/validators.js";

const router = express.Router();

// ✅ GET /api/users?role=investor (list users by role)
router.get("/", async (req, res) => {
  try {
    const { role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).select("_id name email role profile");

    const formatted = users.map(u => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      profile: u.profile || {}
    }));

    return res.json(formatted);
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/users/me (current logged-in user profile)
router.get("/me", auth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id).select("-password");
    if (!me) return res.status(404).json({ message: "User not found" });

    return res.json({
      id: me._id,
      name: me.name,
      email: me.email,
      role: me.role,
      profile: me.profile || {},
      createdAt: me.createdAt
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/users/:id (public profile read)
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    return res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profile: user.profile || {},
      createdAt: user.createdAt
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/users/:id (update own profile)
router.put("/:id", auth, profileUpdateValidation, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    if (req.user.id !== req.params.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    ).select("-password");

    return res.json({
      id: updated._id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      profile: updated.profile || {},
      createdAt: updated.createdAt
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

export default router;
