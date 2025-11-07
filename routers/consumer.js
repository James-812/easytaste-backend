import express from "express";
import {
  getAllConsumer,
  getConsumerEmail,
  postConsumer,
  getConsumerByID,
  updateConsumer,
  deleteConsumer,
} from "../controllers/consumerController.js";
import multer from "multer";
import path from "path";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/consumerProfile/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + ext);
  },
});

const upload = multer({ storage });

router.post("/create", upload.single("profile"), postConsumer);

router.get("/selectAll", getAllConsumer);
router.get("/selectEmail", getConsumerEmail);

router.get("/selectAdmin:id", getConsumerByID);

router.put("/update:id", upload.single("profile"), updateConsumer);

router.delete("/delete:id", deleteConsumer);

export default router;
