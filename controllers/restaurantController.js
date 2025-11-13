import db from "../database.js";
import bcrypt, { hash } from "bcrypt";

export const postRestaurant = async (req, res) => {
  const q =
    "INSERT INTO restaurants (`restaurantsName`,`restaurantsPhone`,`restaurantsAddress`,`restaurantsLatitude`,`restaurantsLongitude`,`restaurantsImage`,`restaurantownerID`) VALUES (?)";

  const filename = req.file.filename;

  const values = [
    req.body.name,
    req.body.phone,
    req.body.address,
    req.body.lat,
    req.body.lng,
    filename,
    req.body.ownerID,
  ];
  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Restaurant Successfully!!!");
  });
};

export const getAllRes = async (req, res) => {
  const dataQuery = `SELECT * FROM restaurants`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM restaurants`;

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
      restaurantsImage: `http://localhost:8800/restaurantImage/${restaurant.restaurantsImage}`,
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

// restaurantController.js
export const getResByOwnerID = async (req, res) => {
  const resOwnerID = req.params.id;

  const dataQuery = `
    SELECT 
      r.*,
      COUNT(m.menusID) AS menuCount
    FROM restaurants r
    LEFT JOIN menus m ON r.restaurantsID = m.restaurantsID
    WHERE r.restaurantownerID = ?
    GROUP BY r.restaurantsID
  `;

  try {
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [resOwnerID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data: full image URL + ensure menuCount is number
    const resInfos = dataResults.map((resInfo) => ({
      ...resInfo,
      restaurantsImage: resInfo.restaurantsImage
        ? `http://localhost:8800/restaurantImage/${resInfo.restaurantsImage}`
        : null,
      menuCount: parseInt(resInfo.menuCount) || 0,
    }));

    res.json({
      data: resInfos,
    });
  } catch (err) {
    console.error("Error fetching restaurants by owner:", err);
    res.status(500).json({ error: "Failed to fetch restaurants" });
  }
};

export const getResByID = async (req, res) => {
  const resID = req.params.id;
  console.log(resID);
  const dataQuery = `SELECT * FROM restaurants WHERE restaurantsID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [resID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const resDetails = dataResults.map((resDetail) => ({
      ...resDetail,
      restaurantsImage: `http://localhost:8800/restaurantImage/${resDetail.restaurantsImage}`,
    }));

    res.json({
      data: resDetails,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updateRestaurant = async (req, res) => {
  const restaurantID = req.params.id;
  const q =
    "UPDATE restaurants SET `restaurantsName`=?, `restaurantsPhone`=?, `restaurantsAddress`=?, `restaurantsLatitude`=?, `restaurantsLongitude`=?,  `restaurantsImage`=?, `restaurantownerID`=? WHERE restaurantsID =?";
  const filename = req.file.filename;

  const values = [
    req.body.name,
    req.body.phone,
    req.body.address,
    req.body.lat,
    req.body.lng,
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
  const q = "DELETE FROM restaurants WHERE restaurantsID =?";
  db.query(q, [restaurantID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Restaurant has been deleted successfully");
  });
};

const getDistanceFromLatLonInKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const deg2rad = (deg) => deg * (Math.PI / 180);
// Get restaurant by location
export const getNearbyRes = (req, res) => {
  const { lat, lng } = req.query;

  if (!lat || !lng) {
    return res
      .status(400)
      .json({ success: false, message: "lat & lng query params required" });
  }

  const userLat = parseFloat(lat);
  const userLng = parseFloat(lng);
  if (isNaN(userLat) || isNaN(userLng)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid coordinates" });
  }

  const sql = `SELECT 
                 restaurantsID,
                 restaurantsName,
                 restaurantsImage,
                 restaurantsLatitude   AS latitude,
                 restaurantsLongitude  AS longitude
               FROM restaurants`;

  db.query(sql, (err, rows) => {
    if (err) {
      console.error("nearby query error:", err);
      return res
        .status(500)
        .json({ success: false, message: "Database error" });
    }

    const enriched = rows
      .map((r) => {
        const distance = getDistanceFromLatLonInKm(
          userLat,
          userLng,
          r.latitude,
          r.longitude
        );

        const estMinutes = Math.round(10 + distance * 3); // 10 min base + 3 min/km
        const deliveryFee =
          distance <= 2 ? 30 : 30 + Math.round((distance - 2) * 10);

        return {
          restaurantsID: r.restaurantsID,
          restaurantsName: r.restaurantsName,
          restaurantsImage: r.restaurantsImage
            ? `http://localhost:8800/restaurantImage/${r.restaurantsImage}`
            : null,
          latitude: r.latitude,
          longitude: r.longitude,
          distance: Number(distance.toFixed(2)),
          estimatedDelivery: estMinutes,
          deliveryFee,
        };
      })
      .sort((a, b) => a.distance - b.distance);

    res.json({ success: true, data: enriched });
  });
};
