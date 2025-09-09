import AWS from "aws-sdk"; // CHANGE: AWS SDK
import fs from "fs";
import multer from "multer";
import multerS3 from "multer-s3"; // CHANGE: add S3 storage
import path from "path";

// ✅ AWS config
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

// ensure uploads folder exists (local fallback)
const uploadDir = "uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// ✅ choose storage based on env
let storage;
if (process.env.USE_S3 === "true") {
  storage = multerS3({
    s3,
    bucket: process.env.AWS_BUCKET_NAME,
    acl: "public-read", // file can be accessed via URL
    key: function (req, file, cb) {
      cb(null, Date.now() + path.extname(file.originalname));
    },
  });
} else {
  storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
      cb(null, Date.now() + path.extname(file.originalname));
    },
  });
}

// only allow pdf
function fileFilter(req, file, cb) {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files allowed!"), false);
  }
}

// ✅ export upload middleware
const upload = multer({ storage, fileFilter });
export default upload;
