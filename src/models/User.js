import mongoose from "mongoose";

const ProfileSchema = new mongoose.Schema(
  {
    bio: { type: String, default: "" },
    company: { type: String, default: "" },
    location: { type: String, default: "" },
    website: { type: String, default: "" },

    // Simple histories for Week 1; can be expanded later
    startupHistory: [{ title: String, role: String, year: String }],
    investmentHistory: [{ company: String, amount: Number, year: String }]
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ["investor", "entrepreneur"], required: true },
    profile: { type: ProfileSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
