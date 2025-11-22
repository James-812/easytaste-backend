import db from "../database.js";
import bcrypt from "bcrypt";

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

  const dataQuery = `SELECT * FROM bikers LIMIT ? OFFSET ?`;
  const countQuery = `SELECT COUNT(*) AS total FROM bikers`;

  try {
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

    const bikers = dataResults.map((biker) => ({
      ...biker,
      bikerProfile: `http://localhost:8800/bikerProfile/${biker.bikerProfile}`,
    }));

    const totalRecords = countResults[0].total;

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
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [bikerID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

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
      exists,
      message: exists ? "Email already registered" : "Email available",
    });
  });
};

export const getBikerProfile = (req, res) => {
  const bikerId = req.auth.id;
  console.log("Biker ID from token:", bikerId);

  const bikerQuery = `SELECT 
       b.*,
       COUNT(o.orderID) AS deliveries,
       COALESCE(SUM(o.deliveryFee), 0) AS earnings,
       COALESCE(
        SUM(CASE WHEN DATE(o.updatedAt) = CURDATE() THEN o.deliveryFee ELSE 0 END),
        0
      ) AS dailyEarnings,
       COALESCE(AVG(r.rating), 0) AS rating
     FROM bikers b
     LEFT JOIN orders o ON b.bikersID = o.order_bikerID AND o.orderStatus = 'delivered'
     LEFT JOIN rating r ON r.ratingOrderID = o.orderID
     LEFT JOIN rating_types rt ON r.ratingTypeID = rt.ratingTypeID AND rt.ratingTypeName = 'Bikers'
     WHERE b.bikersID = ?
     GROUP BY b.bikersID`;

  const bikesQuery = `SELECT * FROM bikes WHERE bikersID = ?`;

  db.query(bikerQuery, [bikerId], (err, bikerData) => {
    if (err) {
      console.error("DB Error:", err);
      return res.status(500).json({ error: "DB Error", detail: err.message });
    }
    if (bikerData.length === 0)
      return res.status(404).json({ message: "Biker not found" });

    const biker = bikerData[0];

    // Fetch all bikes for this biker
    db.query(bikesQuery, [bikerId], (err, bikesData) => {
      if (err) return res.status(500).json(err);

      res.status(200).json({
        ...biker,
        rating: biker.rating ? parseFloat(biker.rating).toFixed(1) : "N/A",
        bikerProfile: `http://localhost:8800/bikerProfile/${biker.bikerProfile}`,
        bikes: bikesData.map((bike) => ({
          id: bike.bikesID,
          brand: bike.bikesBrand,
          model: bike.bikesModel,
          plate: bike.bikesPlate,
          color: bike.bikeColor,
        })),
      });
    });
  });
};

// Add a new bike
export const addBike = (req, res) => {
  const bikerId = req.auth.id;
  const { brand, model, plate, color } = req.body;

  if (!brand || !plate) {
    return res.status(400).json({ message: "Brand and plate are required" });
  }

  // Check if plate already exists for this biker
  const checkQ = "SELECT * FROM bikes WHERE bikersID = ? AND bikesPlate = ?";
  db.query(checkQ, [bikerId, plate], (err, data) => {
    if (err) return res.status(500).json(err);
    if (data.length > 0) {
      return res
        .status(400)
        .json({ message: "This plate is already registered" });
    }

    const q =
      "INSERT INTO bikes (`bikersID`, `bikesBrand`, `bikesModel`, `bikesPlate`, `bikeColor`) VALUES (?)";
    const values = [bikerId, brand, model, plate, color];

    db.query(q, [values], (err, result) => {
      if (err) return res.status(500).json(err);
      res.status(200).json({
        message: "Bike added successfully",
        bikeId: result.insertId,
      });
    });
  });
};

// Update a specific bike
export const updateBike = (req, res) => {
  const bikerId = req.auth.id;
  const bikeId = req.params.bikeId;
  const { brand, model, plate, color } = req.body;

  if (!brand || !plate) {
    return res.status(400).json({ message: "Brand and plate are required" });
  }

  // Verify this bike belongs to this biker
  const checkQ = "SELECT * FROM bikes WHERE bikesID = ? AND bikersID = ?";
  db.query(checkQ, [bikeId, bikerId], (err, data) => {
    if (err) return res.status(500).json(err);
    if (data.length === 0) {
      return res
        .status(404)
        .json({ message: "Bike not found or unauthorized" });
    }

    // Check if new plate conflicts with other bikes
    const plateCheckQ =
      "SELECT * FROM bikes WHERE bikersID = ? AND bikesPlate = ? AND bikesID != ?";
    db.query(plateCheckQ, [bikerId, plate, bikeId], (err, plateData) => {
      if (err) return res.status(500).json(err);
      if (plateData.length > 0) {
        return res
          .status(400)
          .json({ message: "This plate is already used by another bike" });
      }

      const q =
        "UPDATE bikes SET bikesBrand=?, bikesModel=?, bikesPlate=?, bikeColor=? WHERE bikesID=? AND bikersID=?";
      db.query(
        q,
        [brand, model, plate, color, bikeId, bikerId],
        (err, result) => {
          if (err) return res.status(500).json(err);
          if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Bike not found" });
          }
          res.status(200).json({ message: "Bike updated successfully" });
        }
      );
    });
  });
};

// Delete a specific bike
export const deleteBike = (req, res) => {
  const bikerId = req.auth.id;
  const bikeId = req.params.bikeId;

  // Verify this bike belongs to this biker
  const checkQ = "SELECT * FROM bikes WHERE bikesID = ? AND bikersID = ?";
  db.query(checkQ, [bikeId, bikerId], (err, data) => {
    if (err) return res.status(500).json(err);
    if (data.length === 0) {
      return res
        .status(404)
        .json({ message: "Bike not found or unauthorized" });
    }

    const q = "DELETE FROM bikes WHERE bikesID = ? AND bikersID = ?";
    db.query(q, [bikeId, bikerId], (err, result) => {
      if (err) return res.status(500).json(err);
      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Bike not found" });
      }
      res.status(200).json({ message: "Bike deleted successfully" });
    });
  });
};

// Legacy function - keeping for backward compatibility
export const upsertBike = (req, res) => {
  const bikerId = req.auth.id;
  const { brand, model, plate, color } = req.body;

  const checkQ = "SELECT * FROM bikes WHERE bikersID = ?";
  db.query(checkQ, [bikerId], (err, data) => {
    if (err) return res.status(500).json(err);

    if (data.length > 0) {
      const bikeId = data[0].bikesID;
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

// Replace the updateBiker function in bikerController.js

export const updateBiker = async (req, res) => {
  const bikerID = req.params.id;

  try {
    // Get current biker data first
    const getCurrentQuery = "SELECT * FROM bikers WHERE bikersID = ?";
    const currentData = await new Promise((resolve, reject) => {
      db.query(getCurrentQuery, [bikerID], (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    if (currentData.length === 0) {
      return res.status(404).json({ error: "Biker not found" });
    }

    const currentBiker = currentData[0];

    // Prepare values for update
    const name = req.body.name || currentBiker.bikersName;
    const age = req.body.age || currentBiker.bikersAge;
    const nrc = req.body.nrc || currentBiker.bikersNRC;
    const email = req.body.email || currentBiker.bikersEmail;
    const phone = req.body.phone || currentBiker.bikersPhone;
    const address = req.body.address || currentBiker.bikersAddress;
    const lat = req.body.lat || currentBiker.latitude;
    const lng = req.body.lng || currentBiker.longitude;

    // Handle password - only hash if new password provided
    let password = currentBiker.bikersPassword;
    if (req.body.password && req.body.password.trim() !== "") {
      password = await bcrypt.hash(req.body.password, 10);
    }

    // Handle profile image - keep old one if no new file uploaded
    const filename = req.file ? req.file.filename : currentBiker.bikerProfile;

    const q =
      "UPDATE bikers SET `bikersName`=?, `bikersAge`=?, `bikersNRC`=?, `bikersEmail`=?, `bikersPassword`=?, `bikersPhone`=?, `bikersAddress`=?, `latitude`=?, `longitude`=?, `bikerProfile`=? WHERE bikersID =?";

    const values = [
      name,
      age,
      nrc,
      email,
      password,
      phone,
      address,
      lat,
      lng,
      filename,
    ];

    db.query(q, [...values, bikerID], (err, data) => {
      if (err) return res.status(500).json({ error: err.message });
      return res.json({ message: "Biker has been updated successfully" });
    });
  } catch (err) {
    console.error("Update biker error:", err);
    return res.status(500).json({ error: "Failed to update biker" });
  }
};

export const deleteBiker = (req, res) => {
  const bikerID = req.params.id;
  const q = "DELETE FROM bikers WHERE bikersID =?";
  db.query(q, [bikerID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Biker has been deleted successfully");
  });
};

export const getBikeById = (req, res) => {
  const { bikeId } = req.params;

  db.query("SELECT * FROM bikes WHERE bikesID = ?", [bikeId], (err, bikes) => {
    if (err)
      return res
        .status(500)
        .json({ error: "Database error", detail: err.message });
    if (bikes.length === 0)
      return res.status(404).json({ error: "Bike not found" });

    const bike = bikes[0];
    res.json({
      id: bike.bikesID,
      brand: bike.bikesBrand,
      model: bike.bikesModel,
      plate: bike.bikesPlate,
      color: bike.bikeColor,
    });
  });
};
