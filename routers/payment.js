// src/routes/payment.js
import express from "express";
import db from "../database.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/* ----------  GET ALL PAYMENT TYPES  ---------- */
router.get("/types", (req, res) => {
  db.query("SELECT * FROM payment_types", (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

/* ----------  GET SAVED CARDS FOR CONSUMER  ---------- */
router.get("/saved", authMiddleware(["consumer"]), (req, res) => {
  const consumerID = req.auth.id;
  db.query(
    "SELECT * FROM payment_infos WHERE consumerID = ?",
    [consumerID],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

/* ----------  SAVE NEW CARD  ---------- */
router.post("/card", authMiddleware(["consumer"]), (req, res) => {
  const { last_four, brand, exp_month, exp_year, card_no } = req.body;
  const consumerID = req.auth.id;

  const typeName = brand.toLowerCase().includes("debit")
    ? "Debit Card"
    : "Credit Card";

  db.query(
    "SELECT paymentTypeID FROM payment_types WHERE paymentTypeName = ?",
    [typeName],
    (err, rows) => {
      if (err || !rows.length)
        return res.status(400).json({ error: "Invalid card type" });

      const paymentTypeID = rows[0].paymentTypeID;

      db.query(
        `INSERT INTO payment_infos
           (consumerID, paymentTypeID, last_four, brand, exp_month, exp_year, card_no)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          consumerID,
          paymentTypeID,
          last_four,
          brand,
          exp_month,
          exp_year,
          card_no,
        ],
        (err, result) => {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ paymentInfoID: result.insertId });
        }
      );
    }
  );
});

/* ----------  DELETE SAVED CARD  ---------- */
router.delete("/card/:id", authMiddleware(["consumer"]), (req, res) => {
  const consumerID = req.auth.id;
  db.query(
    "DELETE FROM payment_infos WHERE payment_infosID = ? AND consumerID = ?",
    [req.params.id, consumerID],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      if (result.affectedRows === 0)
        return res.status(404).json({ error: "Not found" });
      res.json({ success: true });
    }
  );
});

export default router;
