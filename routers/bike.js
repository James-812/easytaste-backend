import express from "express";
import { deleteBike, upsertBike } from "../controllers/bikeController.js";
import multer from "multer";
import path from "path";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/bikerProfile/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + ext);
  },
});

const upload = multer({ storage });

router.post("/bike", authMiddleware, upload.none(), upsertBike);

router.put("/bike", authMiddleware, upload.none(), upsertBike);

router.delete("/delete:id", authMiddleware, deleteBike);

export default router;
