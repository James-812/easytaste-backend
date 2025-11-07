import express from "express";
import {
  getAllResOwner,
  getResOwnerEmail,
  postResOwner,
  getResOwnerByID,
  updateResOwner,
  deleteResOwner,
} from "../controllers/restaurantOwnerController.js";
import multer from "multer";
import path from "path";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/resOwnerProfile/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + ext);
  },
});

const upload = multer({ storage });

router.post("/create", upload.single("profile"), postResOwner);

router.get("/selectAll", getAllResOwner);
router.get("/selectEmail", getResOwnerEmail);

router.get("/selectAdmin:id", getResOwnerByID);

router.put("/update:id", upload.single("profile"), updateResOwner);

router.delete("/delete:id", deleteResOwner);

export default router;
