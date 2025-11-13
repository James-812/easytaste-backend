import db from "../database.js";

const query = (sql, params) => {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
  });
};

export const postMenu = async (req, res) => {
  try {
    await query("START TRANSACTION");

    const { restaurantID, category, name, description, isCustomizable, price } =
      req.body;

    const filename = req.file.filename;

    const q =
      "INSERT INTO menus (`restaurantsID`,`menuCategoriesID`,`menusName`,`menusDescription`,`is_customizable`,`base_price`,`menusImage`) VALUES (?,?,?,?,?,?,?)";

    const menuResult = await query(q, [
      restaurantID,
      category,
      name,
      description || null,
      isCustomizable || 0,
      price,
      filename,
    ]);

    const menusID = menuResult.insertId;
    console.log(menusID);

    const ingredients = req.body.ingredients || [];
    console.log(ingredients);
    if (isCustomizable === "1" && ingredients.length > 0) {
      const ingredientValues = ingredients.map((ing) => [
        menusID,
        ing.id,
        ing.quantity,
        ing.price,
      ]);
      const menuIngSql = `
        INSERT INTO menu_ingredient (menusID, ingredientsID, ingredientQuantity, ingredientPrice)
        VALUES ?
      `;
      await query(menuIngSql, [ingredientValues]);
    }
    await query("COMMIT");
    res.status(201).json({ success: true, data: { menusID } });
  } catch (error) {
    await query("ROLLBACK");
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to create menu" });
  }
};

export const getAllMenus = async (req, res) => {
  const dataQuery = `SELECT * FROM menus`;

  // count total number of records
  const countQuery = `SELECT COUNT(*) AS total FROM menus`;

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
    const menus = dataResults.map((menu) => ({
      ...menu,
      menusImage: `http://localhost:8800/menuImage/${menu.menusImage}`,
    }));

    // Extract total count
    const totalRecords = countResults[0].total;

    // Return both paginated data and total records
    res.json({
      data: menus,
      totalRecords,
    });
  } catch (err) {
    res.json(err);
  }
};

export const getMenuByResID = async (req, res) => {
  const resID = req.params.id;

  const queryStr = `
    SELECT 
      m.*,
      mi.ingredientsID,
      mi.ingredientQuantity,
      mi.ingredientPrice,
      i.ingredientsName,
      i.ingredientUnit,
      ic.ingredientCategoriesName
    FROM menus m
    LEFT JOIN menu_ingredient mi ON m.menusID = mi.menusID
    LEFT JOIN ingredients i ON mi.ingredientsID = i.ingredientsID
    LEFT JOIN ingredient_categories ic ON i.ingredientCategoryID = ic.ingredientCategoriesID
    WHERE m.restaurantsID = ?
    ORDER BY m.menusID, mi.ingredientsID
  `;

  try {
    const results = await new Promise((resolve, reject) => {
      db.query(queryStr, [resID], (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    // Group by menu
    const menuMap = {};
    results.forEach((row) => {
      const menuId = row.menusID;
      if (!menuMap[menuId]) {
        menuMap[menuId] = {
          ...row,
          ingredients: [],
          menusImage: `http://localhost:8800/menuImage/${row.menusImage}`,
        };
      }
      if (row.ingredientsID) {
        menuMap[menuId].ingredients.push({
          ingredientsID: row.ingredientsID,
          ingredientsName: row.ingredientsName,
          ingredientQuantity: row.ingredientQuantity,
          ingredientPrice: row.ingredientPrice,
          ingredientUnit: row.ingredientUnit,
          ingredientCategoryName: row.ingredientCategoriesName || null,
        });
      }
    });

    const menuList = Object.values(menuMap);
    res.json({ data: menuList });
  } catch (err) {
    console.error(err);
    res.status(500).json(err);
  }
};

export const getMenuByID = async (req, res) => {
  const menuID = req.params.id;
  const query = `
    SELECT 
      m.*,
      mi.ingredientsID,
      mi.ingredientQuantity,
      mi.ingredientPrice,
      i.ingredientsName,
      i.ingredientUnit
    FROM menus m
    LEFT JOIN menu_ingredient mi ON m.menusID = mi.menusID
    LEFT JOIN ingredients i ON mi.ingredientsID = i.ingredientsID
    WHERE m.menusID = ?
  `;

  try {
    const results = await new Promise((resolve, reject) => {
      db.query(query, [menuID], (err, data) => {
        if (err) reject(err);
        resolve(data);
      });
    });

    if (results.length === 0) {
      return res.status(404).json({ message: "Menu not found" });
    }

    // Group ingredients
    const menu = {
      ...results[0],
      ingredients: results
        .filter((row) => row.ingredientsID !== null)
        .map((row) => ({
          ingredientsID: row.ingredientsID,
          ingredientsName: row.ingredientsName,
          ingredientQuantity: row.ingredientQuantity,
          ingredientPrice: row.ingredientPrice,
          ingredientUnit: row.ingredientUnit,
        })),
    };

    // Transform image URL
    menu.menusImage = `http://localhost:8800/menuImage/${menu.menusImage}`;

    res.json({ data: [menu] }); // match your existing format
  } catch (err) {
    res.status(500).json(err);
  }
};

export const updateMenu = async (req, res) => {
  const menuID = req.params.id;

  try {
    await query("START TRANSACTION");
    const { restaurantID, category, name, description, isCustomizable, price } =
      req.body;
    const filename = req.file.filename;

    const q =
      "UPDATE menus SET `restaurantsID`=?, `menuCategoriesID`=?, `menusName`=?, `menusDescription`=?, `is_customizable`=?,  `base_price`=?, `menusImage`=? WHERE menusID =?";
    await query(q, [
      restaurantID,
      category,
      name,
      description || null,
      isCustomizable,
      price,
      filename,
      menuID,
    ]);

    //Delete old ingredients
    await query(`DELETE FROM menu_ingredient WHERE menusID = ?`, [menuID]);

    const ingredients = Array.isArray(req.body.ingredients)
      ? req.body.ingredients
      : [];

    if (isCustomizable === "1" && ingredients.length > 0) {
      const ingredientValues = ingredients.map((ing) => [
        menuID,
        ing.id,
        ing.quantity,
        ing.price,
      ]);

      const ingSql = `INSERT INTO menu_ingredient (menusID, ingredientsID, ingredientQuantity, ingredientPrice) VALUES ?`;
      await query(ingSql, [ingredientValues]);
    }
    await query("COMMIT");
    res.json({ success: true });
  } catch (error) {
    await query("ROLLBACK");
    res.status(500).json({ success: false });
  }
};

export const deleteMenu = (req, res) => {
  const menuID = req.params.id;
  const q = "DELETE FROM menus WHERE menusID =?";
  db.query(q, [menuID], (err, data) => {
    if (err) return res.json(err);
    return res.json("Menu has been deleted successfully");
  });
};
