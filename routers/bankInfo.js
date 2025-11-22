import express from "express";
import {
  getBankInfoByOwner,
  upsertBankInfo,
  deleteBankInfo,
} from "../controllers/bankInfoController.js";

const router = express.Router();

router.get("/owner/:ownerID", getBankInfoByOwner);

router.post("/upsert", upsertBankInfo);

router.delete("/delete/:id", deleteBankInfo);

export default router;
