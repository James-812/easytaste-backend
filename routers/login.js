import express from "express";
import {
  loginAuthentication,
  ResLoginAuthentication,
} from "../controllers/loginController.js";

const router = express.Router();

router.post("/login", loginAuthentication);
router.post("/restaurantLogin", ResLoginAuthentication);

export default router;
