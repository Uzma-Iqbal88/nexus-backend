// routes/collaborations.js
import express from "express";

const router = express.Router();

// GET all collaboration requests (static demo)
router.get("/", (req, res) => {
  res.json([
    {
      id: "1",
      investorId: "123",
      status: "pending",
      message: "I am interested in your startup",
      createdAt: new Date(),
      investor: {
        name: "John Doe",
        avatarUrl: "",
        isOnline: true,
      },
    },
    {
      id: "2",
      investorId: "124",
      status: "pending",
      message: "Looking forward to collaborating",
      createdAt: new Date(),
      investor: {
        name: "Minahil",
        avatarUrl: "",
        isOnline: true,
      },
    },
  ]);
});

// ✅ Future-proof (dynamic from DB)
// Uncomment this later when you want real data from MongoDB
/*
router.get("/", async (req, res) => {
  try {
    const collaborations = await Collaboration.find()
      .populate("investor", "name avatarUrl isOnline")
      .populate("entrepreneur", "name");
    res.json(collaborations);
  } catch (error) {
    console.error("Error fetching collaborations:", error);
    res.status(500).json({ error: "Server error" });
  }
});
*/

export default router;
