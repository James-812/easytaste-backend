import jwt from "jsonwebtoken";

const authMiddleware =
  (allowedRoles = []) =>
  (req, res, next) => {
    // Now a factory function
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    try {
      const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, {
        clockTolerance: 30,
      });

      if (!decoded.id || !decoded.role) {
        return res.status(401).json({ error: "Invalid token payload" });
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
        return res.status(403).json({ error: "Forbidden: Wrong role" });
      }

      req.auth = { id: decoded.id, role: decoded.role };

      console.log("Token received:", token);
      console.log("Decoded JWT:", decoded);
      next();
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
  };

export default authMiddleware;
