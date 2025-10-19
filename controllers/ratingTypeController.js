import db from "../database.js";

export const postRatingType = (req, res) => {
  const q = "INSERT INTO rating_types (`ratingTypeName`) VALUES (?)";

  const values = [req.body.ratingTypeName];

  console.log(values);

  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Rating Type Successfully!!!");
  });
};

export const getAllRatingType = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;
  console.log(page);
  console.log(offset);
  // fetch paginated data
  const dataQuery = `SELECT * FROM rating_types LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM rating_types`;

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
    const ratingTypes = dataResults.map((ratingType) => ({
      ...ratingType,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: ratingTypes,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getRatingType = async (req, res) => {
  const ratingTypeID = req.params.id;
  const dataQuery = `SELECT * FROM rating_types WHERE ratingTypeID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [ratingTypeID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const ratingType_details = dataResults.map((ratingType_detail) => ({
      ...ratingType_detail,
    }));

    res.json({
      data: ratingType_details,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updateRatingType = (req, res) => {
  const ratingTypeID = req.params.id;
  const q = "UPDATE rating_types SET `ratingTypeName`=? WHERE ratingTypeID =?";

  const values = [req.body.ratingTypeName];

  db.query(q, [...values, ratingTypeID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Rating Type has been updated successfully");
  });
};

export const deleteRatingType = (req, res) => {
  const ratingTypeID = req.params.id;
  const q = "DELETE FROM rating_types WHERE ratingTypeID =?";
  db.query(q, [ratingTypeID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Rating Type has been deleted successfully");
  });
};
