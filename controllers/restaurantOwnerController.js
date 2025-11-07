import db from "../database.js";
import bcrypt, { hash } from "bcrypt";

export const postResOwner = async (req, res) => {
  const q =
    "INSERT INTO restaurant_owners (`restaurantownerFirstName`,`restaurantownerLastName`,`restaurantownerEmail`,`restaurantownerPhone`,`restaurantrownerPassword`,`restaurantownerProfile`) VALUES (?)";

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
    return res.json("Added Restaurant Owner Successfully!!!");
  });
};

export const getAllResOwner = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;
  console.log(page);
  console.log(offset);
  // fetch paginated data
  const dataQuery = `SELECT * FROM restaurant_owners LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM restaurant_owners`;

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
    const restaurantOwners = dataResults.map((restaurantOwner) => ({
      ...restaurantOwner,
      restaurantownerProfile: `http://localhost:8800/consumerProfile/${restaurantOwner.restaurantownerProfile}`,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: restaurantOwners,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getResOwnerByID = async (req, res) => {
  const resOwnerID = req.params.id;
  const dataQuery = `SELECT * FROM restaurant_owners WHERE restaurantownerID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [resOwnerID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const resOwnerInfos = dataResults.map((resOwnerInfo) => ({
      ...resOwnerInfo,
      restaurantownerProfile: `http://localhost:8800/adminProfile/${resOwnerInfo.restaurantownerProfile}`,
    }));

    res.json({
      data: resOwnerInfos,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getResOwnerEmail = async (req, res) => {
  const { email } = req.query;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: "Email query parameter is required",
    });
  }
  const q =
    "SELECT restaurantownerID FROM restaurant_owners WHERE LOWER(restaurantownerEmail) = LOWER(?) LIMIT 1";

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

export const updateResOwner = (req, res) => {
  const resOwnerID = req.params.id;
  const q =
    "UPDATE restaurant_owners SET `restaurantownerFirstName`=?, `restaurantownerLastName`=?, `restaurantownerEmail`=?, `restaurantownerPhone`=?, `restaurantrownerPassword`=?,  `restaurantownerProfile`=? WHERE restaurantownerID =?";
  const filename = req.file.filename;

  const values = [
    req.body.firstName,
    req.body.lastName,
    req.body.email,
    req.body.phone,
    hashPw,
    filename,
  ];

  db.query(q, [...values, resOwnerID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Restaurant Owner has been updated successfully");
  });
};

export const deleteResOwner = (req, res) => {
  const resOwnerID = req.params.id;
  const q = "DELETE FROM restaurant_owners WHERE restaurantownerID =?";
  db.query(q, [resOwnerID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Restaurant Owner has been deleted successfully");
  });
};
