import express from "express";

import multer from "multer";
import path from "path";
import {
  deleteRatingType,
  getAllRatingType,
  getRatingType,
  postRatingType,
  updateRatingType,
} from "../controllers/ratingTypeController.js";

const router = express.Router();

const upload = multer();

router.post("/create", upload.none(), postRatingType);

router.get("/selectAll", getAllRatingType);

router.get("/select:id", getRatingType);

router.put("/update:id", upload.none(), updateRatingType);

router.delete("/delete:id", deleteRatingType);

export default router;
