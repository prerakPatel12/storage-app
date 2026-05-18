import express from "express";
import { getDashboard, logActivity, getWeeklyReport } from "../controllers/analyticsController.js";

const router = express.Router();

router.get("/dashboard", getDashboard);
router.get("/weekly-report", getWeeklyReport);
router.post("/log", logActivity);

export default router;
