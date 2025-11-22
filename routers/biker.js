import express from "express";
import {
  deleteBiker,
  getAllBikers,
  getBikerByID,
  getBikerEmail,
  getBikerProfile,
  postBiker,
  updateBiker,
  upsertBike,
  deleteBike,
  addBike,
  updateBike,
  getBikeById,
} from "../controllers/bikerController.js";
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

router.post("/create", upload.single("profile"), postBiker);

router.get("/selectAll", getAllBikers);
router.get("/selectEmail", getBikerEmail);

router.get("/selectAdmin:id", getBikerByID);
router.get("/profile", authMiddleware(["biker"]), (req, res, next) => {
  console.log("Auth passed, req.auth:", req.auth);
  getBikerProfile(req, res, next);
});
router.post("/bikes", authMiddleware(["biker"]), upload.none(), addBike);
router.put(
  "/bikes/:bikeId",
  authMiddleware(["biker"]),
  upload.none(),
  updateBike
);
router.delete("/bikes/:bikeId", authMiddleware(["biker"]), deleteBike);

router.get(
  "/bikes/:bikeId",
  authMiddleware(["biker", "consumer", "owner"]),
  getBikeById
);

router.put("/update:id", upload.single("profile"), updateBiker);

router.delete("/delete:id", deleteBiker);

export default router;
