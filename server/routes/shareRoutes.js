import express from "express";
import checkAuth from "../middlewares/authMiddleware.js";
import {
  shareWithEmail,
  generateShareLink,
  accessViaLink,
  getShareInfo,
  updatePermission,
  revokeAccess,
  revokeLink,
} from "../controllers/shareController.js";

const router = express.Router();

router.get("/link/:linkToken", accessViaLink);

router.get("/:resourceType/:resourceId", checkAuth, getShareInfo);
router.post("/:resourceType/:resourceId/email", checkAuth, shareWithEmail);
router.post("/:resourceType/:resourceId/link", checkAuth, generateShareLink);
router.delete("/:resourceType/:resourceId/link", checkAuth, revokeLink);
router.patch("/:resourceType/:resourceId/user/:userId", checkAuth, updatePermission);
router.delete("/:resourceType/:resourceId/user/:userId", checkAuth, revokeAccess);

export default router;
