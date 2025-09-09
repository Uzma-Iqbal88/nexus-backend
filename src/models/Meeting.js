import mongoose from "mongoose";

const meetingSchema = new mongoose.Schema(
  {
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    participant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    time: { type: Date, required: true },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
    roomId: { type: String, required: true },
  },
  { timestamps: true }
);

// 👇 virtual id field
meetingSchema.virtual("id").get(function () {
  return this._id.toHexString();
});

// 👇 ensure virtuals are included in JSON
meetingSchema.set("toJSON", {
  virtuals: true,
});

const Meeting = mongoose.model("Meeting", meetingSchema);

export default Meeting;
