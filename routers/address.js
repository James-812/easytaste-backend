import express from "express";
import {
  getAllByConsumerID,
  postAddress,
  updateAddress,
  deleteAddress,
} from "../controllers/addressController.js";
import multer from "multer";
import path from "path";
import authMiddleware from "../middleware/authMiddleware.js";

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

router.post("/add", authMiddleware, upload.none(), postAddress);

router.get("/list", authMiddleware, getAllByConsumerID);

router.put("/default/:id", authMiddleware, upload.none(), updateAddress);
router.delete("/:id", authMiddleware, deleteAddress);

export default router;
