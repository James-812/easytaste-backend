import express from "express";
import {
  getAllRes,
  postRestaurant,
  getResByOwnerID,
  getResByID,
  updateRestaurant,
  deleteRestaurant,
  getNearbyRes,
} from "../controllers/restaurantController.js";
import multer from "multer";
import path from "path";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/restaurantImage/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + "-" + ext);
  },
});

const upload = multer({ storage });

router.post("/create", upload.single("image"), postRestaurant);

router.get("/selectAll", getAllRes);
router.get("/selectByOwnerID:id", getResByOwnerID);
router.get("/selectByID:id", getResByID);
router.put("/update:id", upload.single("image"), updateRestaurant);
router.delete("/delete:id", deleteRestaurant);
router.get("/nearby", getNearbyRes);

export default router;
