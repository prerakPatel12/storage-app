import express from "express";
import {
  uploadFile,
  getFile,
  renameFile,
  deleteFile,
  setFilePassword,
  verifyFilePassword,
  getFileMeta,
  logTimeSpent,
} from "../controllers/fileController.js";
import {
  getRelatedFiles,
  analyzeAndLinkRelated,
  manuallyLinkFile,
  unlinkFile,
} from "../controllers/fileRelationshipController.js";

const router = express.Router();

router.post("/upload/:parentDirId?", uploadFile);
router.get("/:id", getFile);
router.get("/:id/meta", getFileMeta);
router.patch("/:id", renameFile);
router.delete("/:id", deleteFile);

router.post("/:id/password", setFilePassword);
router.post("/:id/verify-password", verifyFilePassword);

router.post("/:id/time", logTimeSpent);

router.get("/:id/related", getRelatedFiles);
router.post("/:id/related/analyze", analyzeAndLinkRelated);
router.post("/:id/related/link", manuallyLinkFile);
router.delete("/:id/related/:relatedId", unlinkFile);

export default router;
