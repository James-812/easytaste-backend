import express from "express";
import {
  loginAuthentication,
  ResLoginAuthentication,
  refreshToken,
  BikerLoginAuth,
  AdminLoginAuth,
} from "../controllers/loginController.js";

const router = express.Router();

router.post("/login", loginAuthentication);
router.post("/restaurantLogin", ResLoginAuthentication);
router.post("/bikerLogin", BikerLoginAuth);
router.post("/adminLogin", AdminLoginAuth);

router.post("/refresh", refreshToken);

export default router;
