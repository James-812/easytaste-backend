import express from "express";
import {
  getAllMenus,
  postMenu,
  getMenuByResID,
  getMenuByID,
  updateMenu,
  deleteMenu,
} from "../controllers/menuController.js";
import multer from "multer";
import path from "path";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/menuImage/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + ext);
  },
});

const upload = multer({ storage });

router.post("/create", upload.single("image"), postMenu);

router.get("/selectAll", getAllMenus);
router.get("/selectByResID:id", getMenuByResID);
router.get("/selectByID:id", getMenuByID);
router.put("/update:id", upload.single("image"), updateMenu);

router.delete("/delete:id", deleteMenu);

export default router;
