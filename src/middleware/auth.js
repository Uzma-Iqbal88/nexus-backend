// middleware/auth.js
import jwt from "jsonwebtoken";

export default function auth(req, res, next) {
  const authHeader = req.header("Authorization"); // "Bearer <token>"

  if (!authHeader) {
    return res.status(401).json({ message: "No token, auth denied" });
  }

  // "Bearer xyz" → sirf xyz nikalna
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : authHeader;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    console.log("🔑 Decoded JWT:", decoded); 
    // expected: { id: "...", role: "entrepreneur/investor" }

    // ✅ set user in request
    req.user = {
      id: decoded.id,   // ab hamesha available
      role: decoded.role,
    };

    next();
  } catch (err) {
    console.error("❌ JWT verify error:", err);
    return res.status(401).json({ message: "Token invalid or expired" });
  }
}
