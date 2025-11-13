import db from "../database.js";

export const postMenuIngredient = (req, res) => {
  const q =
    "INSERT INTO menu_ingredient (`ingredientPrice`,`ingredientQuantity`,`menusID`,`ingredientsID`) VALUES (?)";

  const values = [
    req.body.price,
    req.body.quantity,
    req.body.menusID,
    req.body.ingredientsID,
  ];

  db.query(q, [values], (err, data) => {
    if (err) return res.json(err);
    return res.json("Added Menu Ingredient Successfully!!!");
  });
};

export const getAllIngredient = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 5;
  const offset = (page - 1) * limit;

  // fetch paginated data
  const dataQuery = `SELECT * FROM ingredients LIMIT ? OFFSET ?`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM ingredients`;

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
    const ingredients = dataResults.map((ingredient) => ({
      ...ingredient,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: ingredients,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getIngredientByID = async (req, res) => {
  const ingredientID = req.params.id;
  const dataQuery = `SELECT * FROM ingredients WHERE ingredientsID=?`;

  try {
    // Execute both queries
    const [dataResults] = await Promise.all([
      new Promise((resolve, reject) => {
        db.query(dataQuery, [ingredientID], (err, data) => {
          if (err) reject(err);
          resolve(data);
        });
      }),
    ]);

    // Transform data to include full URL for adminProfile
    const ingredient_details = dataResults.map((ingredient_detail) => ({
      ...ingredient_detail,
    }));

    res.json({
      data: ingredient_details,
    });
  } catch (err) {
    res.json(err);
  }
};

export const updateIngredient = (req, res) => {
  const ingredientID = req.params.id;
  const q =
    "UPDATE ingredients SET `ingredientsName`=?,`ingredientUnit`=?,`ingredientCategoryID`=? WHERE ingredientsID =?";

  const values = [req.body.name, req.body.unit, req.body.category];

  db.query(q, [...values, ingredientID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Ingredient has been updated successfully");
  });
};

export const deleteIngredient = (req, res) => {
  const ingredientID = req.params.id;
  const q = "DELETE FROM ingredients WHERE ingredientsID =?";
  db.query(q, [ingredientID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Ingredient has been deleted successfully");
  });
};
