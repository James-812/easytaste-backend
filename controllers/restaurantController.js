import db from "../database.js";
import bcrypt, { hash } from "bcrypt";

export const postRestaurant = async (req, res) => {
  const q =
    "INSERT INTO restuarants (`restaurantsName`,`restuarantPhone`,`restaurantAddress`,`restuarantsLatitude`,`restuarantsLongitude`,`restuarantsImage`,`restuarantownerID`) VALUES (?)";

  const filename = req.file.filename;

  const values = [
    req.body.name,
    req.body.phone,
    req.body.address,
    req.body.lat,
    req.body.long,
    filename,
    req.body.ownerID,
  ];
  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Restaurant Successfully!!!");
  });
};

export const getAllRes = async (req, res) => {
  const dataQuery = `SELECT * FROM restuarants`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM restuarants`;

  try {
    // Execute both queries
    const [dataResults, countResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, (err, data) => {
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
    const restaurants = dataResults.map((restaurant) => ({
      ...restaurant,
      restuarantsImage: `http://localhost:8800/consumerProfile/${restaurant.restuarantsImage}`,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: restaurants,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getResByOwnerID = async (req, res) => {
  const resOwnerID = req.params.id;
  const dataQuery = `SELECT * FROM restuarants WHERE restuarantownerID=?`;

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
    const resInfos = dataResults.map((resInfo) => ({
      ...resInfo,
      restuarantsImage: `http://localhost:8800/adminProfile/${resInfo.restuarantsImage}`,
    }));

    res.json({
      data: resInfos,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updateRestaurant = (req, res) => {
  const restaurantID = req.params.id;
  const q =
    "UPDATE restuarants SET `restaurantsName`=?, `restuarantPhone`=?, `restaurantAddress`=?, `restuarantsLatitude`=?, `restuarantsLongitude`=?,  `restuarantsImage`=?, `restuarantownerID`=? WHERE restaurantsID =?";
  const filename = req.file.filename;

  const values = [
    req.body.name,
    req.body.phone,
    req.body.address,
    req.body.lat,
    req.body.long,
    filename,
    req.body.ownerID,
  ];

  db.query(q, [...values, restaurantID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Restaurant has been updated successfully");
  });
};

export const deleteRestaurant = (req, res) => {
  const restaurantID = req.params.id;
  const q = "DELETE FROM restuarants WHERE restaurantsID =?";
  db.query(q, [restaurantID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Restaurant has been deleted successfully");
  });
};
