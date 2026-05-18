import express from "express";
import {
  startDriveAuth,
  handleDriveCallback,
  checkDriveConnection,
  disconnectDrive,
  listDriveFiles,
  downloadFile,
} from "../controllers/driveController.js";
import checkAuth from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/connect", checkAuth, startDriveAuth);           
router.get("/callback", handleDriveCallback);                 
router.get("/status", checkAuth, checkDriveConnection);       
router.post("/disconnect", checkAuth, disconnectDrive);       
router.get("/files", checkAuth, listDriveFiles);              
router.get("/download/:fileId", checkAuth, downloadFile);     

export default router;
