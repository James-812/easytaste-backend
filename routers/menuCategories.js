import express from "express";

import {
  postMenuCategories,
  getAllMenuCategories,
  getMenuCategory,
  updateMenuCategories,
  deleteMenuCategories,
} from "../controllers/menuCategoryController.js";

import multer from "multer";
import path from "path";

const router = express.Router();

const upload = multer();

router.post("/create", upload.none(), postMenuCategories);

router.get("/selectAll", getAllMenuCategories);

router.get("/select:id", getMenuCategory);

router.put("/update:id", upload.none(), updateMenuCategories);

router.delete("/delete:id", deleteMenuCategories);

export default router;
