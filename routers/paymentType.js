import express from "express";

import multer from "multer";
import path from "path";
import {
  deletePayType,
  getAllPayType,
  getPayType,
  postPayType,
  updatePayType,
} from "../controllers/paymentTypeController.js";

const router = express.Router();

const upload = multer();

router.post("/create", upload.none(), postPayType);

router.get("/selectAll", getAllPayType);

router.get("/select:id", getPayType);

router.put("/update:id", upload.none(), updatePayType);

router.delete("/delete:id", deletePayType);

export default router;
