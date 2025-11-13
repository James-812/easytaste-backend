import express from "express";
import {
  loginAuthentication,
  ResLoginAuthentication,
  refreshToken,
  BikerLoginAuth,
} from "../controllers/loginController.js";

const router = express.Router();

router.post("/login", loginAuthentication);
router.post("/restaurantLogin", ResLoginAuthentication);
router.post("/bikerLogin", BikerLoginAuth);

router.post("/refresh", refreshToken);

export default router;
