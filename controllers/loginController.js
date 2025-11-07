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
      { userId: consumers.consumersID, email: consumers.consumersEmail },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      { userId: consumers.consumersID, email: consumers.consumersEmail },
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
        name: consumers.consumersName,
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
        ownerID: restaurantOwners.restaurantownerID,
        email: restaurantOwners.restaurantownerEmail,
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      {
        ownerID: restaurantOwners.restaurantownerID,
        email: restaurantOwners.restaurantownerEmail,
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
