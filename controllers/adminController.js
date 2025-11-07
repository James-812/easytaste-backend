import db from "../database.js";
import bcrypt, { hash } from "bcrypt";

export const postAdmin = async (req, res) => {
  const q =
    "INSERT INTO admins (`adminFirstName`,`adminLastName`,`adminEmail`,`adminPhone`,`adminPassword`,`adminPosition`,`adminNRCNo`,`adminAddress`,`adminProfile`) VALUES (?)";

  const filename = req.file.filename;

  const password = req.body.password;

  const hashPw = await bcrypt.hash(password, 10);

  const values = [
    req.body.firstname,
    req.body.lastname,
    req.body.email,
    req.body.phone,
    hashPw,
    req.body.position,
    req.body.nrc,
    req.body.address,
    filename,
  ];
  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Admin Successfully!!!");
  });
};

export const getAdmin = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;
  console.log(page);
  console.log(offset);
  // fetch paginated data
  const dataQuery = `SELECT * FROM admins LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM admins`;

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
    const admins = dataResults.map((admin) => ({
      ...admin,
      adminProfile: `http://localhost:8800/adminProfile/${admin.adminProfile}`,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: admins,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getAdminByID = async (req, res) => {
  const adminID = req.params.id;
  const dataQuery = `SELECT * FROM admins WHERE adminID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [adminID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const adminInfos = dataResults.map((adminInfo) => ({
      ...adminInfo,
      adminProfile: `http://localhost:8800/adminProfile/${adminInfo.adminProfile}`,
    }));

    res.json({
      data: adminInfos,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updateAdmin = (req, res) => {
  const adminID = req.params.id;
  const q =
    "UPDATE admins SET `adminFirstName`=?, `adminLastName`=?, `adminEmail`=?, `adminPhone`=?, `adminPassword`=?, `adminPosition`=?, `adminNRCNo`=?, `adminAddress`=?, `adminProfile`=? WHERE adminID =?";
  const filename = req.file.filename;

  const values = [
    req.body.firstname,
    req.body.lastname,
    req.body.email,
    req.body.phone,
    req.body.password,
    req.body.position,
    req.body.nrc,
    req.body.address,
    filename,
  ];

  db.query(q, [...values, adminID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Admin has been updated successfully");
  });
};

export const deleteAdmin = (req, res) => {
  const adminID = req.params.id;
  const q = "DELETE FROM admins WHERE adminID =?";
  db.query(q, [adminID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Admin has been deleted successfully");
  });
};
