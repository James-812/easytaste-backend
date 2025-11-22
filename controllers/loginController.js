// loginController.js
import db from "../database.js";
import bcrypt, { hash } from "bcrypt";
import jwt from "jsonwebtoken";
import fetch from "node-fetch";

export const loginAuthentication = async (req, res) => {
  try {
    const { email, password, recaptchaToken } = req.body;

    // === RECAPTCHA VERIFICATION ===
    if (process.env.RECAPTCHA_BYPASS !== "true") {
      if (!recaptchaToken) {
        return res.status(400).json({ error: "reCAPTCHA token is missing." });
      }

      const recaptchaVerification = await fetch(
        "https://www.google.com/recaptcha/api/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`,
        }
      );

      const recaptchaData = await recaptchaVerification.json();

      if (!recaptchaData.success) {
        return res
          .status(400)
          .json({ error: "reCAPTCHA verification failed. Please try again." });
      }
    } else {
      console.log("reCAPTCHA bypassed (dev mode)");
    }
    // ================================

    // Query database
    const dataQuery = `SELECT * FROM consumers WHERE consumersEmail = ?`;

    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [email], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    if (dataResults.length === 0) {
      return res.status(401).json({ error: "User Not Found" });
    }

    const consumers = dataResults[0];

    // Compare password

    const isPasswordValid = await bcrypt.compare(
      password,
      consumers.consumersPassword
    );
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid password." });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      {
        id: consumers.consumersID,
        email: consumers.consumersEmail,
        role: "consumer",
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      {
        userId: consumers.consumersID,
        email: consumers.consumersEmail,
        role: "consumer",
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    // Send response
    res.json({
      accessToken,
      refreshToken,
      user: {
        id: consumers.consumersID,
        email: consumers.consumersEmail,
        name: consumers.consumersFirstName,
        profile:
          `http://localhost:8800/consumerProfile/${consumers.consumersProfile}` ||
          null,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", {
      message: error.message,
      stack: error.stack,
      sqlMessage: error.sqlMessage,
      sql: error.sql,
    });

    res.status(500).json({ error: "Internal server error." });
  }
};

export const ResLoginAuthentication = async (req, res) => {
  try {
    const { email, password, recaptchaToken } = req.body;

    // === RECAPTCHA VERIFICATION ===
    if (process.env.RECAPTCHA_BYPASS !== "true") {
      if (!recaptchaToken) {
        return res.status(400).json({ error: "reCAPTCHA token is missing." });
      }

      const recaptchaVerification = await fetch(
        "https://www.google.com/recaptcha/api/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`,
        }
      );

      const recaptchaData = await recaptchaVerification.json();

      if (!recaptchaData.success) {
        return res
          .status(400)
          .json({ error: "reCAPTCHA verification failed. Please try again." });
      }
    } else {
      console.log("reCAPTCHA bypassed (dev mode)");
    }
    // ================================

    // Query database
    const dataQuery = `SELECT * FROM restaurant_owners WHERE restaurantownerEmail = ?`;

    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [email], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    if (dataResults.length === 0) {
      return res.status(401).json({ error: "User Not Found" });
    }

    const restaurantOwners = dataResults[0];

    // Compare password

    const isPasswordValid = await bcrypt.compare(
      password,
      restaurantOwners.restaurantrownerPassword
    );
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid password." });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      {
        id: restaurantOwners.restaurantownerID,
        email: restaurantOwners.restaurantownerEmail,
        role: "owner",
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      {
        ownerID: restaurantOwners.restaurantownerID,
        email: restaurantOwners.restaurantownerEmail,
        role: "owner",
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    // Send response
    res.json({
      accessToken,
      refreshToken,
      owner: {
        id: restaurantOwners.restaurantownerID,
        email: restaurantOwners.restaurantownerEmail,
        name: restaurantOwners.restaurantownerFirstName,
        profileImage:
          `http://localhost:8800/resOwnerProfile/${restaurantOwners.restaurantownerProfile}` ||
          null,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", {
      message: error.message,
      stack: error.stack,
      sqlMessage: error.sqlMessage,
      sql: error.sql,
    });

    res.status(500).json({ error: "Internal server error." });
  }
};

//////// Biker Login//////////////
export const BikerLoginAuth = async (req, res) => {
  try {
    const { email, password, recaptchaToken } = req.body;

    // === RECAPTCHA VERIFICATION ===
    if (process.env.RECAPTCHA_BYPASS !== "true") {
      if (!recaptchaToken) {
        return res.status(400).json({ error: "reCAPTCHA token is missing." });
      }

      const recaptchaVerification = await fetch(
        "https://www.google.com/recaptcha/api/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`,
        }
      );

      const recaptchaData = await recaptchaVerification.json();

      if (!recaptchaData.success) {
        return res
          .status(400)
          .json({ error: "reCAPTCHA verification failed. Please try again." });
      }
    } else {
      console.log("reCAPTCHA bypassed (dev mode)");
    }
    // ================================

    // Query database
    const dataQuery = `SELECT * FROM bikers WHERE bikersEmail = ?`;

    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [email], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    if (dataResults.length === 0) {
      return res.status(401).json({ error: "User Not Found" });
    }

    const bikers = dataResults[0];

    // Compare password

    const isPasswordValid = await bcrypt.compare(
      password,
      bikers.bikersPassword
    );
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid password." });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      {
        id: bikers.bikersID,
        email: bikers.bikersEmail,
        role: "biker",
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      {
        bikerID: bikers.bikersID,
        email: bikers.bikersEmail,
        role: "biker",
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    // Send response
    res.json({
      accessToken,
      refreshToken,
      biker: {
        id: bikers.bikersID,
        email: bikers.bikersEmail,
        name: bikers.bikersName,
        profileImage:
          `http://localhost:8800/bikerProfile/${bikers.bikerProfile}` || null,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", {
      message: error.message,
      stack: error.stack,
      sqlMessage: error.sqlMessage,
      sql: error.sql,
    });

    res.status(500).json({ error: "Internal server error." });
  }
};

//////////// Refresh Token////////////////

export const refreshToken = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: "Refresh token required" });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    let payload;
    if (decoded.userId && decoded.role === "consumer") {
      payload = { id: decoded.userId, email: decoded.email, role: "consumer" };
    } else if (decoded.ownerID && decoded.role === "owner") {
      payload = { id: decoded.ownerID, email: decoded.email, role: "owner" };
    } else if (decoded.bikerID && decoded.role === "biker") {
      payload = { id: decoded.bikerID, email: decoded.email, role: "biker" };
    } else if (decoded.adminID && decoded.role === "admin") {
      payload = { id: decoded.adminID, email: decoded.email, role: "admin" };
    } else {
      return res.status(401).json({ error: "Invalid refresh token payload" });
    }

    const newAccessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "15m",
    });

    res.json({ accessToken: newAccessToken });
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired refresh token" });
  }
};

export const AdminLoginAuth = async (req, res) => {
  try {
    const { email, password, recaptchaToken } = req.body;

    // === RECAPTCHA VERIFICATION ===
    if (process.env.RECAPTCHA_BYPASS !== "true") {
      if (!recaptchaToken) {
        return res.status(400).json({ error: "reCAPTCHA token is missing." });
      }

      const recaptchaVerification = await fetch(
        "https://www.google.com/recaptcha/api/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`,
        }
      );

      const recaptchaData = await recaptchaVerification.json();

      if (!recaptchaData.success) {
        return res
          .status(400)
          .json({ error: "reCAPTCHA verification failed. Please try again." });
      }
    } else {
      console.log("reCAPTCHA bypassed (dev mode)");
    }
    // ================================

    // Query database
    const dataQuery = `SELECT * FROM admins WHERE adminEmail = ?`;

    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [email], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    if (dataResults.length === 0) {
      return res.status(401).json({ error: "Admin Not Found" });
    }

    const admin = dataResults[0];

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, admin.adminPassword);

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid password." });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      {
        id: admin.adminID,
        email: admin.adminEmail,
        role: "admin",
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      {
        adminID: admin.adminID,
        email: admin.adminEmail,
        role: "admin",
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    // Send response
    res.json({
      accessToken,
      refreshToken,
      admin: {
        id: admin.adminID,
        email: admin.adminEmail,
        name: admin.adminFirstName,
        profileImage:
          `http://localhost:8800/adminProfile/${admin.adminProfile}` || null,
      },
    });
  } catch (error) {
    console.error("ADMIN LOGIN ERROR:", {
      message: error.message,
      stack: error.stack,
      sqlMessage: error.sqlMessage,
      sql: error.sql,
    });

    res.status(500).json({ error: "Internal server error." });
  }
};
