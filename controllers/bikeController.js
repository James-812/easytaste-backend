import db from "../database.js";

export const upsertBike = (req, res) => {
  const bikerId = req.auth.id;
  const { brand, model, plate, color } = req.body;

  const checkQ = "SELECT * FROM bikes WHERE bikersID = ?";
  db.query(checkQ, [bikerId], (err, data) => {
    if (err) return res.status(500).json(err);

    if (data.length > 0) {
      // Update
      const q =
        "UPDATE bikes SET bikersID=?, bikesBrand=?, bikesModel=?, bikesPlate=?, bikeColor=? WHERE bikesID=?";
      db.query(q, [bikerId, brand, model, plate, color], (err, result) => {
        if (err) return res.status(500).json(err);
        res.status(200).json({ message: "Bike updated" });
      });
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
  const bikerId = req.biker.id;

  const q = "DELETE FROM bikes WHERE bikersID = ?";
  db.query(q, [bikerId], (err, result) => {
    if (err) return res.status(500).json(err);
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Bike not found" });
    res.status(200).json({ message: "Bike deleted" });
  });
};
