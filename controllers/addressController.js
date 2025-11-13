import db from "../database.js";

export const postAddress = (req, res) => {
  const q = `INSERT INTO addresses (consumersID, latitude, longitude, address, label)
     VALUES (?,?,?,?,?)`;

  const { lat, lng, address, label } = req.body;
  const consumerID = req.auth.id;

  console.log(consumerID);

  db.query(q, [consumerID, lat, lng, address, label || "Home"], (err, data) => {
    if (err) {
      console.error("DB Error:", err);
      return res.status(500).json({ error: err.sqlMessage || err });
    }
    return res.json({ success: true, addressID: data.insertId });
  });
};

export const getAllByConsumerID = (req, res) => {
  const consumerID = req.auth.id;

  const q = `SELECT addressID, latitude AS lat, longitude AS lng, address AS full_address, label, is_default 
             FROM addresses 
             WHERE consumersID = ? 
             ORDER BY is_default DESC`;

  db.query(q, [consumerID], (err, results) => {
    if (err) {
      console.error("DB Error:", err);
      return res.status(500).json({ error: err.sqlMessage });
    }

    res.json({ data: results });
  });
};

export const updateAddress = (req, res) => {
  const consumerID = req.auth.id;
  const addressID = req.params.id;

  const q1 = "UPDATE addresses SET is_default = 0 WHERE consumersID = ?";
  const q2 =
    "UPDATE addresses SET is_default = 1 WHERE addressID = ? AND consumersID = ?";

  db.query(q1, [consumerID], (err1) => {
    if (err1) {
      console.error(err1);
      return res.status(500).json({ error: "Failed to reset defaults" });
    }

    db.query(q2, [addressID, consumerID], (err2) => {
      if (err2) {
        console.error(err2);
        return res.status(500).json({ error: "Failed to set default" });
      }
      res.json({ success: true });
    });
  });
};

export const deleteAddress = (req, res) => {
  const consumerID = req.auth.id;
  const addressID = req.params.id;

  const q = "DELETE FROM addresses WHERE addressID = ? AND consumersID = ?";

  db.query(q, [addressID, consumerID], (err, result) => {
    if (err) {
      console.error("DB Error:", err);
      return res.status(500).json({ error: err.sqlMessage });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Address not found" });
    }
    return res.json({ success: true });
  });
};
