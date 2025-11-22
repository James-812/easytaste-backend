import db from "../database.js";
import bcrypt, { hash } from "bcrypt";

export const postConsumer = async (req, res) => {
  const q =
    "INSERT INTO consumers (`consumersFirstName`,`consumersLastName`,`consumersEmail`,`consumersPhone`,`consumersPassword`,`consumersProfile`) VALUES (?)";

  const filename = req.file.filename;

  const password = req.body.password;

  const hashPw = await bcrypt.hash(password, 10);

  const values = [
    req.body.firstName,
    req.body.lastName,
    req.body.email,
    req.body.phone,
    hashPw,
    filename,
  ];
  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Consumer Successfully!!!");
  });
};

export const getAllConsumer = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;
  console.log(page);
  console.log(offset);
  // fetch paginated data
  const dataQuery = `SELECT * FROM consumers LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM consumers`;

  try {
    // Execute both queries
    const [dataResults, countResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [limit, offset], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
      new Promise((resolve, reject) => {
        db.query(countQuery, (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);
    // Transform data to include full URL for consumerProfile
    const consumers = dataResults.map((consumer) => ({
      ...consumer,
      consumersProfile: `http://localhost:8800/consumerProfile/${consumer.consumersProfile}`,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: consumers,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getConsumerByID = async (req, res) => {
  const consumerID = req.params.id;
  const dataQuery = `SELECT * FROM consumers WHERE consumersID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [consumerID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    const consumerInfos = dataResults.map((consumerInfo) => ({
      ...consumerInfo,
      consumersProfile: `http://localhost:8800/consumerProfile/${consumerInfo.consumersProfile}`,
    }));

    res.json({
      data: consumerInfos,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getConsumerEmail = async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: "Email query parameter is required",
    });
  }
  const q =
    "SELECT consumersID FROM consumers WHERE LOWER(consumersEmail) = LOWER(?) LIMIT 1";

  db.query(q, [email], (err, results) => {
    if (err) {
      console.error("Email check DB error:", err);
      return res.status(500).json({
        success: false,
        message: "Database error",
      });
    }

    const exists = results.length > 0;

    res.json({
      success: true,
      exists, // true / false
      message: exists ? "Email already registered" : "Email available",
    });
  });
};

export const updateConsumer = async (req, res) => {
  const consumerID = req.params.id;

  try {
    // Get current consumer data first
    const getCurrentQuery = "SELECT * FROM consumers WHERE consumersID = ?";
    const currentData = await new Promise((resolve, reject) => {
      db.query(getCurrentQuery, [consumerID], (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    if (currentData.length === 0) {
      return res.status(404).json({ error: "Consumer not found" });
    }

    const currentConsumer = currentData[0];

    // Prepare values for update
    const firstName = req.body.firstName || currentConsumer.consumersFirstName;
    const lastName = req.body.lastName || currentConsumer.consumersLastName;
    const email = req.body.email || currentConsumer.consumersEmail;
    const phone = req.body.phone || currentConsumer.consumersPhone;

    // Handle password - only hash if new password provided
    let password = currentConsumer.consumersPassword;
    if (req.body.password && req.body.password.trim() !== "") {
      password = await bcrypt.hash(req.body.password, 10);
    }

    // Handle profile image - keep old one if no new file uploaded
    const filename = req.file
      ? req.file.filename
      : currentConsumer.consumersProfile;

    const q =
      "UPDATE consumers SET `consumersFirstName`=?, `consumersLastName`=?, `consumersEmail`=?, `consumersPhone`=?, `consumersPassword`=?, `consumersProfile`=? WHERE consumersID =?";

    const values = [firstName, lastName, email, phone, password, filename];

    db.query(q, [...values, consumerID], (err, data) => {
      if (err) return res.status(500).json({ error: err.message });
      return res.json({ message: "Consumer has been updated successfully" });
    });
  } catch (err) {
    console.error("Update consumer error:", err);
    return res.status(500).json({ error: "Failed to update consumer" });
  }
};

export const deleteConsumer = (req, res) => {
  const consumerID = req.params.id;
  const q = "DELETE FROM consumers WHERE consumersID =?";
  db.query(q, [consumerID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Consumer has been deleted successfully");
  });
};
