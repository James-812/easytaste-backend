import express from "express";
import {
  deleteIngredientCategories,
  getAllIngredientCategories,
  getIngredientCategory,
  postIngredientCategory,
  updateIngredientCategories,
} from "../controllers/ingredientCategoryController.js";
import multer from "multer";
import path from "path";

const router = express.Router();

const upload = multer();

router.post("/create", upload.none(), postIngredientCategory);

router.get("/selectAll", getAllIngredientCategories);

router.get("/select:id", getIngredientCategory);

router.put("/update:id", upload.none(), updateIngredientCategories);

router.delete("/delete:id", deleteIngredientCategories);

export default router;
