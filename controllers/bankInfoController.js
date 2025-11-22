import db from "../database.js";

// Get bank info for a restaurant owner
export const getBankInfoByOwner = async (req, res) => {
  const ownerID = req.params.ownerID;
  const q = `SELECT * FROM bank_information WHERE resOwnerID = ?`;

  db.query(q, [ownerID], (err, data) => {
    if (err) {
      console.error("Error fetching bank info:", err);
      return res
        .status(500)
        .json({ error: "Failed to fetch bank information" });
    }
    return res.json({ data: data });
  });
};

// Create or update bank information
export const upsertBankInfo = async (req, res) => {
  const {
    bankInfoID,
    restaurantownerID,
    bankName,
    accountNumber,
    accountHolderName,
    branchName,
  } = req.body;

  // If bankInfoID exists, update; otherwise, insert
  if (bankInfoID) {
    const q = `UPDATE bank_information 
               SET bankName = ?, accountNumber = ?, accountHolderName = ?, branchName = ?
               WHERE bank_informationID = ? AND resOwnerID = ?`;

    db.query(
      q,
      [
        bankName,
        accountNumber,
        accountHolderName,
        branchName,
        bankInfoID,
        restaurantownerID,
      ],
      (err, data) => {
        if (err) {
          console.error("Error updating bank info:", err);
          return res
            .status(500)
            .json({ error: "Failed to update bank information" });
        }
        return res.json({
          success: true,
          message: "Bank information updated successfully",
        });
      }
    );
  } else {
    const q = `INSERT INTO bank_information 
               (resOwnerID, bankName, accountNumber, accountHolderName, branchName) 
               VALUES (?, ?, ?, ?, ?)`;

    db.query(
      q,
      [
        restaurantownerID,
        bankName,
        accountNumber,
        accountHolderName,
        branchName,
      ],
      (err, data) => {
        if (err) {
          console.error("Error creating bank info:", err);
          return res
            .status(500)
            .json({ error: "Failed to create bank information" });
        }
        return res.json({
          success: true,
          message: "Bank information added successfully",
          bankInfoID: data.insertId,
        });
      }
    );
  }
};

// Delete bank information
export const deleteBankInfo = async (req, res) => {
  const bankInfoID = req.params.id;
  const q = "DELETE FROM bank_information WHERE bank_informationID = ?";

  db.query(q, [bankInfoID], (err, data) => {
    if (err) {
      console.error("Error deleting bank info:", err);
      return res
        .status(500)
        .json({ error: "Failed to delete bank information" });
    }
    return res.json({
      success: true,
      message: "Bank information deleted successfully",
    });
  });
};
