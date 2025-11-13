import db from "../database.js";
import bcrypt, { hash } from "bcrypt";

export const postBiker = async (req, res) => {
  const q =
    "INSERT INTO bikers (`bikersName`,`bikersAge`,`bikersNRC`,`bikersEmail`,`bikersPassword`,`bikersPhone`,`bikersAddress`,`latitude`,`longitude`,`bikerProfile`) VALUES (?)";

  const filename = req.file.filename;

  const password = req.body.password;

  const hashPw = await bcrypt.hash(password, 10);

  const values = [
    req.body.name,
    req.body.age,
    req.body.nrc,
    req.body.email,
    hashPw,
    req.body.phone,
    req.body.address,
    req.body.lat,
    req.body.lng,
    filename,
  ];
  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Biker Successfully!!!");
  });
};

export const getAllBikers = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;
  console.log(page);
  console.log(offset);
  // fetch paginated data
  const dataQuery = `SELECT * FROM bikers LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM bikers`;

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
    const bikers = dataResults.map((biker) => ({
      ...biker,
      bikerProfile: `http://localhost:8800/bikerProfile/${biker.bikerProfile}`,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: bikers,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getBikerByID = async (req, res) => {
  const bikerID = req.params.id;
  const dataQuery = `SELECT * FROM bikers WHERE bikersID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [bikerID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const bikers = dataResults.map((biker) => ({
      ...biker,
      bikerProfile: `http://localhost:8800/bikerProfile/${biker.bikerProfile}`,
    }));

    res.json({
      data: bikers,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getBikerEmail = async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: "Email query parameter is required",
    });
  }
  const q =
    "SELECT bikersID FROM bikers WHERE LOWER(bikersEmail) = LOWER(?) LIMIT 1";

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

export const getBikerProfile = (req, res) => {
  const bikerId = req.auth.id;
  console.log("Biker ID from token:", bikerId);
  const q = `
    SELECT b.*, bikes.bikesID as bikesID, bikes.bikesBrand, bikes.bikesModel, bikes.bikesPlate, bikes.bikeColor
    FROM bikers b
    LEFT JOIN bikes ON b.bikersID = bikes.bikersID
    WHERE b.bikersID = ?
  `;

  db.query(q, [bikerId], (err, data) => {
    if (err) return res.status(500).json(err);
    if (data.length === 0)
      return res.status(404).json({ message: "Biker not found" });

    const biker = data[0];
    res.status(200).json({
      ...biker,
      bikerProfile: `http://localhost:8800/bikerProfile/${biker.bikerProfile}`,
      bike: biker.bikesID
        ? {
            id: biker.bikesID,
            brand: biker.bikesBrand,
            model: biker.bikesModel,
            plate: biker.bikesPlate,
            color: biker.bikeColor,
          }
        : null,
    });
  });
};

export const upsertBike = (req, res) => {
  const bikerId = req.auth.id;
  const { brand, model, plate, color } = req.body;

  const checkQ = "SELECT * FROM bikes WHERE bikersID = ?";
  db.query(checkQ, [bikerId], (err, data) => {
    if (err) return res.status(500).json(err);

    if (data.length > 0) {
      const bikeId = data[0].bikesID;
      console.log(bikeId);
      // Update
      const q =
        "UPDATE bikes SET bikersID=?, bikesBrand=?, bikesModel=?, bikesPlate=?, bikeColor=? WHERE bikesID=?";
      db.query(
        q,
        [bikerId, brand, model, plate, color, bikeId],
        (err, result) => {
          if (err) return res.status(500).json(err);
          res.status(200).json({ message: "Bike updated" });
        }
      );
    } else {
      // Insert
      const q =
        "INSERT INTO bikes (`bikersID`, `bikesBrand`, `bikesModel`, `bikesPlate`, `bikeColor`) VALUES (?)";
      const values = [bikerId, brand, model, plate, color];
      db.query(q, [values], (err, result) => {
        if (err) return res.status(500).json(err);
        res.status(200).json({ message: "Bike added" });
      });
    }
  });
};

export const deleteBike = (req, res) => {
  const bikerId = req.auth.id;

  const q = "DELETE FROM bikes WHERE bikersID = ?";
  db.query(q, [bikerId], (err, result) => {
    if (err) return res.status(500).json(err);
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Bike not found" });
    res.status(200).json({ message: "Bike deleted" });
  });
};

export const updateBiker = async (req, res) => {
  const bikerID = req.params.id;
  const q =
    "UPDATE bikers SET `bikersName`=?, `bikersAge`=?, `bikersNRC`=?, `bikersEmail`=?, `bikersPassword`=?,  `bikersPhone`=?,  `bikersAddress`=?, `latitude`=?,`longitude`=?, `bikerProfile`=? WHERE bikersID =?";
  const filename = req.file.filename;
  const password = req.body.password;

  const hashPw = await bcrypt.hash(password, 10);
  const values = [
    req.body.name,
    req.body.age,
    req.body.nrc,
    req.body.email,
    hashPw,
    req.body.phone,
    req.body.address,
    req.body.lat,
    req.body.lng,
    filename,
  ];
  db.query(q, [...values, bikerID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Biker has been updated successfully");
  });
};

export const deleteBiker = (req, res) => {
  const bikerID = req.params.id;
  const q = "DELETE FROM bikers WHERE bikersID =?";
  db.query(q, [bikerID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Biker has been deleted successfully");
  });
};
