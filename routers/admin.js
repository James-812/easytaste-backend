import express from "express";
import {
  getAdmin,
  postAdmin,
  getAdminByID,
  updateAdmin,
  deleteAdmin,
} from "../controllers/adminController.js";
import multer from "multer";
import path from "path";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/adminProfile/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + ext);
  },
});

const upload = multer({ storage });

router.post("/create", upload.single("profile"), postAdmin);

router.get("/select", getAdmin);

router.get("/selectAdmin:id", getAdminByID);

router.put("/update:id", upload.single("profile"), updateAdmin);

router.delete("/delete:id", deleteAdmin);

export default router;
