import express from "express";
import Stripe from "stripe";
import auth from "../middleware/auth.js"; // ensure JWT middleware exists
import Transaction from "../models/Transaction.js";

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_12345"); // replace with test key

// 🔹 Deposit funds
router.post("/deposit", auth, async (req, res) => {
  try {
    const { amount } = req.body;

    // Stripe mock payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100, // cents
      currency: "usd",
      payment_method_types: ["card"],
    });

    const transaction = new Transaction({
      userId: req.user.id,
      type: "deposit",
      amount,
      status: "Pending",
    });
    await transaction.save();

    res.json({ clientSecret: paymentIntent.client_secret, transaction });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 🔹 Withdraw funds
router.post("/withdraw", auth, async (req, res) => {
  try {
    const { amount } = req.body;

    const transaction = new Transaction({
      userId: req.user.id,
      type: "withdraw",
      amount,
      status: "Completed", // mock completed
    });
    await transaction.save();

    res.json(transaction);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Transfer route with Mongo transaction
router.post("/transfer", auth, async (req, res) => {
  const session = await Transaction.startSession();
  session.startTransaction();
  try {
    const { toUserId, amount } = req.body;

    const senderTransaction = await Transaction.create(
      [{ userId: req.user.id, type: "transfer", amount, status: "Completed" }],
      { session }
    );

    const receiverTransaction = await Transaction.create(
      [{ userId: toUserId, type: "deposit", amount, status: "Completed" }],
      { session }
    );

    await session.commitTransaction();
    session.endSession();

    res.json({ sender: senderTransaction[0], receiver: receiverTransaction[0] });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ message: err.message });
  }
});


// 🔹 Get transaction history
router.get("/history", auth, async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.id })
      .sort({ createdAt: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
