import db from "../database.js";

export const postMenuCategories = (req, res) => {
  const q = "INSERT INTO menu_categories (`menuCategoriesName`) VALUES (?)";

  const values = [req.body.menuCategoriesName];

  console.log(values);

  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Menu Category Successfully!!!");
  });
};

export const getAllMenuCategories = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;
  console.log(page);
  console.log(offset);
  // fetch paginated data
  const dataQuery = `SELECT * FROM menu_categories LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM menu_categories`;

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
    const menu_categories = dataResults.map((menu_category) => ({
      ...menu_category,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: menu_categories,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getMenuCategory = async (req, res) => {
  const menuCategoryID = req.params.id;
  const dataQuery = `SELECT * FROM menu_categories WHERE menuCategoriesID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [menuCategoryID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const menuCategory_details = dataResults.map((menuCategory_detail) => ({
      ...menuCategory_detail,
    }));

    res.json({
      data: menuCategory_details,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updateMenuCategories = (req, res) => {
  const menuCategoryID = req.params.id;
  const q =
    "UPDATE menu_categories SET `menuCategoriesName`=? WHERE menuCategoriesID =?";

  const values = [req.body.menuCategoriesName];

  db.query(q, [...values, menuCategoryID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Menu Category has been updated successfully");
  });
};

export const deleteMenuCategories = (req, res) => {
  const menuCategoryID = req.params.id;
  const q = "DELETE FROM menu_categories WHERE menuCategoriesID =?";
  db.query(q, [menuCategoryID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Menu Category has been deleted successfully");
  });
};
