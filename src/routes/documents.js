import express from "express";
import fs from "fs";
import path from "path";
import auth from "../middleware/auth.js"; // ✅ Auth middleware added
import upload from "../middleware/upload.js";
import Document from "../models/Document.js";

const router = express.Router();

// 📌 Upload Document (Entrepreneur)
router.post("/upload", auth, upload.single("file"), async (req, res) => {
  try {
    console.log("User:", req.user);  // debug
    console.log("File:", req.file);   // debug

    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    // ✅ CHANGE: handle S3 URL vs local
    const fileUrl = req.file.location || `/uploads/${req.file.filename}`; // multerS3 sets location

    const doc = await Document.create({
      uploadedBy: req.user.id, // ✅ correct
      fileName: req.file.originalname,
      fileUrl,
      mimeType: req.file.mimetype, // ✅ CHANGE: save mimetype
      size: req.file.size,         // ✅ CHANGE: save file size
      version: 1,                  // ✅ CHANGE: default version
      status: "pending",           // ✅ CHANGE: default status
    });

    res.status(201).json({ success: true, document: doc });
  } catch (err) {
    console.log(err); // debug
    res.status(500).json({ success: false, message: err.message });
  }
});


// 📌 Download Document (Entrepreneur)
router.get("/download/:id", async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }

    // ✅ CHANGE: if using S3, redirect to S3 URL instead of local download
    if (doc.fileUrl.startsWith("https://")) {
      return res.redirect(doc.fileUrl);
    }

    const filePath = path.resolve(`.${doc.fileUrl}`);
    console.log("File URL in DB:", doc.fileUrl);
    console.log("Resolved Path:", filePath);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File not found on server" });
    }

    res.download(filePath, doc.fileName);
  } catch (err) {
    console.error("Download error:", err);
    res.status(500).json({ message: "Error downloading file" });
  }
});


// 📌 Get All Documents (Investor)
router.get("/", async (req, res) => {
  try {
    const docs = await Document.find().populate("uploadedBy", "name email");
    res.json(docs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 📌 Sign/Approve Document (Investor)
router.patch("/:id/sign", auth, async (req, res) => {
  try {
    const { signatureUrl } = req.body; // signature image URL (or file handle)
    const doc = await Document.findByIdAndUpdate(
      req.params.id,
      {
        status: "signed",
        signatureUrl,
        signedBy: req.user.id, // ✅ kisne sign kiya save karna
      },
      { new: true }
    );

    if (!doc) {
      return res.status(404).json({ success: false, message: "Document not found" });
    }

    res.json({ success: true, document: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});


// 📌 Delete Document
router.delete("/:id", auth, async (req, res) => {
  try {
    const doc = await Document.findByIdAndDelete(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: "Document not found" });
    }
    res.json({ success: true, message: "Document deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
