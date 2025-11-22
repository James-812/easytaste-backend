import express from "express";
import db from "../database.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

function sendError(res, code, msg, detail = "") {
  return res.status(code).json({ error: msg, detail });
}

// Submit a rating (consumer only)
router.post("/submit", authMiddleware(["consumer"]), (req, res) => {
  const { orderID, ratingTypeID, rating, comment } = req.body;
  const consumerID = req.auth.id;

  if (!orderID || !ratingTypeID || !rating) {
    return sendError(res, 400, "Missing required fields");
  }

  if (rating < 1 || rating > 5) {
    return sendError(res, 400, "Rating must be between 1 and 5");
  }

  // Verify order belongs to consumer and is delivered
  db.query(
    "SELECT * FROM orders WHERE orderID = ? AND order_consumerID = ? AND orderStatus = 'delivered'",
    [orderID, consumerID],
    (err, orders) => {
      if (err) return sendError(res, 500, "DB Error", err.message);
      if (orders.length === 0)
        return sendError(res, 404, "Order not found or not delivered");

      const order = orders[0];

      // Check if rating already exists
      db.query(
        "SELECT * FROM rating WHERE ratingOrderID = ? AND ratingTypeID = ?",
        [orderID, ratingTypeID],
        (err, existing) => {
          if (err) return sendError(res, 500, "DB Error", err.message);
          if (existing.length > 0)
            return sendError(res, 400, "Rating already submitted");

          // Insert rating
          db.query(
            `INSERT INTO rating (ratingOrderID, ratingTypeID, rating, comment) 
             VALUES (?, ?, ?, ?)`,
            [orderID, ratingTypeID, rating, comment || null],
            (err, result) => {
              if (err) return sendError(res, 500, "Failed to save rating");
              res.json({ success: true, ratingID: result.insertId });
            }
          );
        }
      );
    }
  );
});

// Get rating types
router.get("/types", (req, res) => {
  db.query("SELECT * FROM rating_types", (err, rows) => {
    if (err) return sendError(res, 500, "DB Error", err.message);
    res.json(rows);
  });
});

// Get restaurant average rating
router.get("/restaurant/:restaurantID", (req, res) => {
  const { restaurantID } = req.params;

  db.query(
    `SELECT AVG(r.rating) as avgRating, COUNT(r.ratingID) as totalRatings
     FROM rating r
     JOIN orders o ON r.ratingOrderID = o.orderID
     JOIN rating_types rt ON r.ratingTypeID = rt.ratingTypeID
     WHERE o.order_restaurantID = ? AND rt.ratingTypeName = 'Restaurant'`,
    [restaurantID],
    (err, rows) => {
      if (err) return sendError(res, 500, "DB Error", err.message);
      res.json({
        avgRating: rows[0].avgRating
          ? parseFloat(rows[0].avgRating).toFixed(1)
          : 0,
        totalRatings: rows[0].totalRatings || 0,
      });
    }
  );
});

// Get menu item average rating
router.get("/menu/:menuID", (req, res) => {
  const { menuID } = req.params;

  db.query(
    `SELECT AVG(r.rating) as avgRating, COUNT(r.ratingID) as totalRatings
     FROM rating r
     JOIN rating_types rt ON r.ratingTypeID = rt.ratingTypeID
     WHERE rt.ratingTypeName = 'Meal' 
     AND r.ratingOrderID IN (
       SELECT omi.orderID FROM order_menu_item omi WHERE omi.menuID = ?
     )`,
    [menuID],
    (err, rows) => {
      if (err) return sendError(res, 500, "DB Error", err.message);
      res.json({
        avgRating: rows[0].avgRating
          ? parseFloat(rows[0].avgRating).toFixed(1)
          : 0,
        totalRatings: rows[0].totalRatings || 0,
      });
    }
  );
});

// Get biker average rating
router.get("/biker/:bikerID", (req, res) => {
  const { bikerID } = req.params;

  db.query(
    `SELECT AVG(r.rating) as avgRating, COUNT(r.ratingID) as totalRatings
     FROM rating r
     JOIN orders o ON r.ratingOrderID = o.orderID
     JOIN rating_types rt ON r.ratingTypeID = rt.ratingTypeID
     WHERE o.order_bikerID = ? AND rt.ratingTypeName = 'Bikers'`,
    [bikerID],
    (err, rows) => {
      if (err) return sendError(res, 500, "DB Error", err.message);
      res.json({
        avgRating: rows[0].avgRating
          ? parseFloat(rows[0].avgRating).toFixed(1)
          : 0,
        totalRatings: rows[0].totalRatings || 0,
      });
    }
  );
});

// Get ratings for an order (check if consumer has rated)
router.get("/order/:orderID", authMiddleware(["consumer"]), (req, res) => {
  const { orderID } = req.params;
  const consumerID = req.auth.id;

  // Verify order belongs to consumer
  db.query(
    "SELECT * FROM orders WHERE orderID = ? AND order_consumerID = ?",
    [orderID, consumerID],
    (err, orders) => {
      if (err) return sendError(res, 500, "DB Error", err.message);
      if (orders.length === 0) return sendError(res, 404, "Order not found");

      db.query(
        `SELECT r.*, rt.ratingTypeName 
         FROM rating r
         JOIN rating_type rt ON r.ratingTypeID = rt.ratingTypeID
         WHERE r.ratingOrderID = ?`,
        [orderID],
        (err, ratings) => {
          if (err) return sendError(res, 500, "DB Error", err.message);
          res.json(ratings);
        }
      );
    }
  );
});

export default router;
