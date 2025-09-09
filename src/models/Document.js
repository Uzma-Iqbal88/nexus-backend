import mongoose from "mongoose";

const DocumentSchema = new mongoose.Schema(
  {
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true }, // Local ya S3 URL
    mimeType: { type: String }, // ✅ e.g., application/pdf
    size: { type: Number },     // ✅ file size in bytes
    version: { type: Number, default: 1 },
    status: { type: String, enum: ["pending", "signed"], default: "pending" },
    signatureUrl: { type: String, default: "" }, // ✅ investor ka signature image
  },
  { timestamps: true }
);

export default mongoose.model("Document", DocumentSchema);
