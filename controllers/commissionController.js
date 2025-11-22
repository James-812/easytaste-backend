import db from "../database.js";

// Get weekly commission summary for all restaurants
export const getWeeklyCommissions = async (req, res) => {
  const { weekStart, weekEnd } = req.query;

  // If no dates provided, use current week
  const start =
    weekStart ||
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const end = weekEnd || new Date().toISOString().split("T")[0];

  const query = `
    SELECT 
      r.restaurantsID,
      r.restaurantsName,
      r.restaurantsImage,
      ro.restaurantownerID,
      CONCAT(ro.restaurantownerFirstName, ' ', ro.restaurantownerLastName) AS ownerName,
      ro.restaurantownerEmail,
      ro.restaurantownerPhone,
      COUNT(DISTINCT o.orderID) AS totalOrders,
      SUM(o.totalAmount) AS totalOrderAmount,
      SUM(o.totalAmount) * 0.20 AS commissionAmount,
      SUM(o.totalAmount) * 0.80 AS transferAmount,
      ot.transferID,
      ot.transferStatus,
      ot.transferDate
    FROM restaurants r
    INNER JOIN restaurant_owners ro ON r.restaurantownerID = ro.restaurantownerID
    LEFT JOIN orders o ON r.restaurantsID = o.order_restaurantID 
      AND o.orderStatus = 'delivered'
      AND DATE(o.updatedAt) BETWEEN ? AND ?
    LEFT JOIN orderfee_transfer ot ON r.restaurantsID = ot.restaurantID
      AND ot.weekStart = ? AND ot.weekEnd = ?
    GROUP BY r.restaurantsID, r.restaurantsName, r.restaurantsImage, 
             ro.restaurantownerID, ro.restaurantownerFirstName, 
             ro.restaurantownerLastName, ro.restaurantownerEmail, 
             ro.restaurantownerPhone, ot.transferID, ot.transferStatus, ot.transferDate
    HAVING totalOrderAmount > 0
    ORDER BY totalOrderAmount DESC
  `;

  try {
    const results = await new Promise((resolve, reject) => {
      db.query(query, [start, end, start, end], (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    const commissions = results.map((item) => ({
      ...item,
      restaurantsImage: item.restaurantsImage
        ? `http://localhost:8800/restaurantImage/${item.restaurantsImage}`
        : null,
      totalOrderAmount: parseFloat(item.totalOrderAmount || 0).toFixed(2),
      commissionAmount: parseFloat(item.commissionAmount || 0).toFixed(2),
      transferAmount: parseFloat(item.transferAmount || 0).toFixed(2),
      totalOrders: parseInt(item.totalOrders || 0),
    }));

    res.json({
      success: true,
      weekStart: start,
      weekEnd: end,
      data: commissions,
    });
  } catch (err) {
    console.error("Error fetching weekly commissions:", err);
    res.status(500).json({
      success: false,
      error: "Failed to fetch commission data",
    });
  }
};

// Get bank accounts for a restaurant owner
export const getRestaurantBankAccounts = async (req, res) => {
  const { ownerID } = req.params;

  const query = `
    SELECT 
      bi.*
    FROM bank_information bi
    WHERE bi.resOwnerID = ?
  `;

  try {
    const results = await new Promise((resolve, reject) => {
      db.query(query, [ownerID], (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    res.json({
      success: true,
      data: results,
    });
  } catch (err) {
    console.error("Error fetching bank accounts:", err);
    res.status(500).json({
      success: false,
      error: "Failed to fetch bank accounts",
    });
  }
};

// Process commission transfer
export const processTransfer = async (req, res) => {
  const {
    restaurantID,
    weekStart,
    weekEnd,
    totalOrderAmount,
    commissionRate,
    commissionAmount,
    transferAmount,
    bankInfoID,
    adminID,
    notes,
  } = req.body;

  // Validate required fields
  if (
    !restaurantID ||
    !weekStart ||
    !weekEnd ||
    !totalOrderAmount ||
    !bankInfoID ||
    !adminID
  ) {
    return res.status(400).json({
      success: false,
      error: "Missing required fields",
    });
  }

  // Check if transfer already exists for this week
  const checkQuery = `
    SELECT transferID FROM orderfee_transfer 
    WHERE restaurantID = ? AND weekStart = ? AND weekEnd = ?
  `;

  try {
    const existing = await new Promise((resolve, reject) => {
      db.query(checkQuery, [restaurantID, weekStart, weekEnd], (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        error: "Transfer already processed for this week",
      });
    }

    // Insert transfer record
    const insertQuery = `
      INSERT INTO orderfee_transfer 
      (restaurantID, weekStart, weekEnd, totalOrderAmount, commissionRate, 
       commissionAmount, transferAmount, bankInfoID, adminID, transferStatus, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?)
    `;

    const result = await new Promise((resolve, reject) => {
      db.query(
        insertQuery,
        [
          restaurantID,
          weekStart,
          weekEnd,
          totalOrderAmount,
          commissionRate || 20.0,
          commissionAmount,
          transferAmount,
          bankInfoID,
          adminID,
          notes || null,
        ],
        (err, data) => {
          if (err) reject(err);
          resolve(data);
        }
      );
    });

    res.json({
      success: true,
      message: "Transfer processed successfully",
      transferID: result.insertId,
    });
  } catch (err) {
    console.error("Error processing transfer:", err);
    res.status(500).json({
      success: false,
      error: "Failed to process transfer",
    });
  }
};

// Get transfer history
export const getTransferHistory = async (req, res) => {
  const { restaurantID, startDate, endDate } = req.query;

  let query = `
    SELECT 
      ot.*,
      r.restaurantsName,
      CONCAT(ro.restaurantownerFirstName, ' ', ro.restaurantownerLastName) AS ownerName,
      bi.bankName,
      bi.accountNumber,
      bi.accountHolderName,
      CONCAT(a.adminFirstName, ' ', a.adminLastName) AS adminName
    FROM orderfee_transfer ot
    INNER JOIN restaurants r ON ot.restaurantID = r.restaurantsID
    INNER JOIN restaurant_owners ro ON r.restaurantownerID = ro.restaurantownerID
    INNER JOIN bank_information bi ON ot.bankInfoID = bi.bank_informationID
    INNER JOIN admins a ON ot.adminID = a.adminID
    WHERE 1=1
  `;

  const params = [];

  if (restaurantID) {
    query += ` AND ot.restaurantID = ?`;
    params.push(restaurantID);
  }

  if (startDate) {
    query += ` AND ot.weekStart >= ?`;
    params.push(startDate);
  }

  if (endDate) {
    query += ` AND ot.weekEnd <= ?`;
    params.push(endDate);
  }

  query += ` ORDER BY ot.transferDate DESC`;

  try {
    const results = await new Promise((resolve, reject) => {
      db.query(query, params, (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    res.json({
      success: true,
      data: results,
    });
  } catch (err) {
    console.error("Error fetching transfer history:", err);
    res.status(500).json({
      success: false,
      error: "Failed to fetch transfer history",
    });
  }
};
