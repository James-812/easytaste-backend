import express from "express";
import {
  getWeeklyCommissions,
  getRestaurantBankAccounts,
  processTransfer,
  getTransferHistory,
} from "../controllers/commissionController.js";

const router = express.Router();

// Get weekly commission summary
router.get("/weekly", getWeeklyCommissions);

// Get bank accounts for restaurant owner
router.get("/bank-accounts/:ownerID", getRestaurantBankAccounts);

// Process transfer
router.post("/transfer", processTransfer);

// Get transfer history
router.get("/history", getTransferHistory);

export default router;
