import db from "../database.js";

export const postPayType = (req, res) => {
  const q = "INSERT INTO payment_types (`paymentTypeName`) VALUES (?)";

  const values = [req.body.paymentTypeName];

  console.log(values);

  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Payment Type Successfully!!!");
  });
};

export const getAllPayType = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;
  console.log(page);
  console.log(offset);
  // fetch paginated data
  const dataQuery = `SELECT * FROM payment_types LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM payment_types`;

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

    // Transform data to include full URL for adminProfile
    const payTypes = dataResults.map((payType) => ({
      ...payType,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: payTypes,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getPayType = async (req, res) => {
  const payTypeID = req.params.id;
  const dataQuery = `SELECT * FROM payment_types WHERE paymentTypeID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [payTypeID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const payType_details = dataResults.map((payType_detail) => ({
      ...payType_detail,
    }));

    res.json({
      data: payType_details,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updatePayType = (req, res) => {
  const payTypeID = req.params.id;
  const q =
    "UPDATE payment_types SET `paymentTypeName`=? WHERE paymentTypeID =?";

  const values = [req.body.paymentTypeName];

  db.query(q, [...values, payTypeID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Payment Type has been updated successfully");
  });
};

export const deletePayType = (req, res) => {
  const payTypeID = req.params.id;
  const q = "DELETE FROM payment_types WHERE paymentTypeID =?";
  db.query(q, [payTypeID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Payment Type has been deleted successfully");
  });
};
