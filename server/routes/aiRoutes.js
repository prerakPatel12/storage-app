import express from "express";
import {
  processFileWithAI,
  askQuestionFromFile,
  generateNotes,
  getStoredNotes,
  processVideoToNotes,
  getVideoNotes,
  applyAISuggestedName,
  getAIMeta,
} from "../controllers/aiController.js";

const router = express.Router();

router.post("/process/:fileId", processFileWithAI);

router.post("/ask/:fileId", askQuestionFromFile);

router.post("/notes/:fileId", generateNotes);
router.get("/notes/:fileId", getStoredNotes);

router.post("/video-notes/:fileId", processVideoToNotes);
router.get("/video-notes/:fileId", getVideoNotes);

router.post("/apply-name/:fileId", applyAISuggestedName);
router.get("/meta/:fileId", getAIMeta);

export default router;
