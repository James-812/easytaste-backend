import db from "../database.js";

export const postIngredientCategory = (req, res) => {
  const q =
    "INSERT INTO ingredient_categories (`ingredientCategoriesName`) VALUES (?)";

  const values = [req.body.ingredientCategoriesName];

  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Ingredient Category Successfully!!!");
  });
};

export const getAllIngredientCategories = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;

  // fetch paginated data
  const dataQuery = `SELECT * FROM ingredient_categories LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM ingredient_categories`;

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
    const ingredient_categories = dataResults.map((ingredient_category) => ({
      ...ingredient_category,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: ingredient_categories,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getIngredientCategory = async (req, res) => {
  const ingredientCategoryID = req.params.id;
  const dataQuery = `SELECT * FROM ingredient_categories WHERE ingredientCategoriesID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [ingredientCategoryID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const ingredientCategory_details = dataResults.map(
      (ingredientCategory_detail) => ({
        ...ingredientCategory_detail,
      })
    );

    res.json({
      data: ingredientCategory_details,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updateIngredientCategories = (req, res) => {
  const ingredientCategoryID = req.params.id;
  const q =
    "UPDATE ingredient_categories SET `ingredientCategoriesName`=? WHERE ingredientCategoriesID =?";

  const values = [req.body.ingredientCategoriesName];

  db.query(q, [...values, ingredientCategoryID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Ingredient Category has been updated successfully");
  });
};

export const deleteIngredientCategories = (req, res) => {
  const ingredientCategoryID = req.params.id;
  const q = "DELETE FROM ingredient_categories WHERE ingredientCategoriesID =?";
  db.query(q, [ingredientCategoryID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Ingredient Category has been deleted successfully");
  });
};
