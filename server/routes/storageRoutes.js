import express from "express";
import { getStorageInfo } from "../controllers/storageController.js";

const router = express.Router();

router.get("/", getStorageInfo);

export default router;
