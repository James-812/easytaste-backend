import express from "express";
import {
  deleteIngredient,
  getAllIngredient,
  getIngredientByID,
  postIngredient,
  updateIngredient,
} from "../controllers/ingredientController.js";
import multer from "multer";
import path from "path";

const router = express.Router();

const upload = multer();

router.post("/create", upload.none(), postIngredient);

router.get("/selectAll", getAllIngredient);

router.get("/select:id", getIngredientByID);

router.put("/update:id", upload.none(), updateIngredient);

router.delete("/delete:id", deleteIngredient);

export default router;
