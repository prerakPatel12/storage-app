import { readFileSync, existsSync, unlinkSync } from "fs";
import { execSync } from "child_process";
import { promisify } from "util";
import { exec } from "child_process";
import File from "../models/fileModel.js";

const execAsync = promisify(exec);
const STORAGE_PATH = process.env.STORAGE_PATH || "./storage";

const IMAGE_MIME = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

const TEXT_EXTS = [".txt", ".md", ".js", ".ts", ".jsx", ".tsx", ".py", ".json", ".html", ".css", ".java", ".c", ".cpp"];
const IMAGE_EXTS = Object.keys(IMAGE_MIME);
const VIDEO_EXTS = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".flv", ".wmv", ".m4v"];
const AUDIO_EXTS = [".mp3", ".wav", ".ogg", ".aac", ".m4a", ".flac"];

async function askGemini(prompt, fileBase64, mimeType) {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

  const parts = [];
  if (fileBase64 && mimeType) {
    parts.push({ inline_data: { mime_type: mimeType, data: fileBase64 } });
  }
  parts.push({ text: prompt });

  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts }] }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error: ${err}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

function extractTextFromFile(filePath, extension) {
  if (extension === ".pdf") {
    try {
      return execSync(`pdftotext "${filePath}" -`, { timeout: 15000 }).toString();
    } catch {
      return null;
    }
  }
  if (TEXT_EXTS.includes(extension)) {
    return readFileSync(filePath, "utf-8");
  }
  return null;
}

function readImageAsBase64(filePath, extension) {
  const buf = readFileSync(filePath);
  return {
    base64: buf.toString("base64"),
    mimeType: IMAGE_MIME[extension] || "image/jpeg",
  };
}

async function checkFfmpeg() {
  try {
    execSync("ffmpeg -version", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export const processFileWithAI = async (req, res, next) => {
  const { fileId } = req.params;
  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });

    const filePath = `${process.cwd()}/${STORAGE_PATH}/${fileId}${file.extension}`;
    if (!existsSync(filePath)) return res.status(404).json({ error: "File not found on disk." });

    const ext = file.extension.toLowerCase();
    const isImage = IMAGE_EXTS.includes(ext);

    let summary, tagsRaw, suggestedName;

    if (isImage) {
      const { base64, mimeType } = readImageAsBase64(filePath, ext);
      [summary, tagsRaw, suggestedName] = await Promise.all([
        askGemini("Describe and summarize what is in this image in 3-5 sentences.", base64, mimeType),
        askGemini('Return ONLY a JSON array of 3-7 smart tags describing this image (e.g. ["nature","landscape","sunset"]). No markdown, no explanation.', base64, mimeType),
        askGemini("Suggest a short descriptive filename (without extension) for this image. Return ONLY the filename, nothing else.", base64, mimeType),
      ]);
    } else {
      const text = extractTextFromFile(filePath, ext);
      if (!text) return res.status(422).json({ error: "Cannot extract text from this file type." });
      const truncated = text.slice(0, 8000);
      [summary, tagsRaw, suggestedName] = await Promise.all([
        askGemini(`Summarize this document in 3-5 sentences:\n\n${truncated}`),
        askGemini(`Return ONLY a JSON array of 3-7 smart tags (e.g. ["invoice","finance","2024"]). No markdown, no explanation:\n\n${truncated}`),
        askGemini(`Suggest a short descriptive filename (without extension). Return ONLY the filename, nothing else:\n\n${truncated}`),
      ]);
    }

    let tags = [];
    try {
      tags = JSON.parse(tagsRaw.replace(/```json|```/g, "").trim());
    } catch {
      tags = tagsRaw.split(",").map((t) => t.trim().replace(/[^a-zA-Z0-9\-_]/g, "")).filter(Boolean);
    }

    file.aiSummary = summary.trim();
    file.aiTags = tags;
    file.aiSuggestedName = suggestedName.trim();
    await file.save();

    res.json({ summary: file.aiSummary, tags: file.aiTags, suggestedName: file.aiSuggestedName });
  } catch (err) {
    next(err);
  }
};

export const askQuestionFromFile = async (req, res, next) => {
  const { fileId } = req.params;
  const { question } = req.body;
  if (!question) return res.status(400).json({ error: "Question is required." });

  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });

    const filePath = `${process.cwd()}/${STORAGE_PATH}/${fileId}${file.extension}`;
    const ext = file.extension.toLowerCase();
    const isImage = IMAGE_EXTS.includes(ext);

    let answer;
    if (isImage) {
      const { base64, mimeType } = readImageAsBase64(filePath, ext);
      answer = await askGemini(`Answer this question about the image: "${question}"`, base64, mimeType);
    } else {
      const text = extractTextFromFile(filePath, ext);
      if (!text) return res.status(422).json({ error: "Cannot extract text from this file type." });
      answer = await askGemini(
        `Based on the following document, answer this question: "${question}"\n\nDocument:\n${text.slice(0, 8000)}`
      );
    }

    res.json({ question, answer: answer.trim() });
  } catch (err) {
    next(err);
  }
};

export const generateNotes = async (req, res, next) => {
  const { fileId } = req.params;
  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });

    const filePath = `${process.cwd()}/${STORAGE_PATH}/${fileId}${file.extension}`;
    if (!existsSync(filePath)) return res.status(404).json({ error: "File not found on disk." });

    const ext = file.extension.toLowerCase();
    const isImage = IMAGE_EXTS.includes(ext);

    let raw;
    const notesPrompt = `You are an expert academic note-taker. Analyze this content and return ONLY valid JSON — no markdown fences, no extra text — in exactly this format:
{
  "summary": "A clear 3-5 sentence overview",
  "keyPoints": ["point 1", "point 2", "point 3", "point 4", "point 5"],
  "importantQuestions": ["Question 1?", "Question 2?", "Question 3?"]
}`;

    if (isImage) {
      const { base64, mimeType } = readImageAsBase64(filePath, ext);
      raw = await askGemini(notesPrompt + "\n\nAnalyze the image above.", base64, mimeType);
    } else {
      const text = extractTextFromFile(filePath, ext);
      if (!text) return res.status(422).json({ error: "Cannot extract text from this file type." });
      raw = await askGemini(notesPrompt + `\n\nDocument:\n${text.slice(0, 10000)}`);
    }

    let notes;
    try {
      notes = JSON.parse(raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim());
    } catch {
      return res.status(500).json({ error: "AI returned invalid format. Please try again." });
    }

    if (!notes.summary || !Array.isArray(notes.keyPoints) || !Array.isArray(notes.importantQuestions)) {
      return res.status(500).json({ error: "AI response was incomplete. Please try again." });
    }

    file.aiNotes = {
      summary: notes.summary,
      keyPoints: notes.keyPoints,
      importantQuestions: notes.importantQuestions,
      generatedAt: new Date(),
    };
    await file.save();

    res.json({ fileId, fileName: file.name, notes: file.aiNotes, storedAt: new Date() });
  } catch (err) {
    next(err);
  }
};

export const getStoredNotes = async (req, res, next) => {
  const { fileId } = req.params;
  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id })
      .select("name extension aiNotes")
      .lean();
    if (!file) return res.status(404).json({ error: "File not found!" });

    const hasNotes = file.aiNotes && (file.aiNotes.summary || file.aiNotes.keyPoints?.length > 0);
    if (!hasNotes) {
      return res.status(404).json({ error: "No notes stored yet. Use POST /ai/notes/:fileId to generate them.", hasNotes: false });
    }

    res.json({ fileId, fileName: file.name, notes: file.aiNotes, hasNotes: true });
  } catch (err) {
    next(err);
  }
};

export const processVideoToNotes = async (req, res, next) => {
  const { fileId } = req.params;
  let tempAudioPath = null;

  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });

    const ext = file.extension.toLowerCase();
    const isVideo = VIDEO_EXTS.includes(ext);
    const isAudio = AUDIO_EXTS.includes(ext);

    if (!isVideo && !isAudio) {
      return res.status(422).json({ error: `Unsupported file type "${ext}". Supported: ${[...VIDEO_EXTS, ...AUDIO_EXTS].join(", ")}` });
    }

    const filePath = `${process.cwd()}/${STORAGE_PATH}/${fileId}${file.extension}`;
    if (!existsSync(filePath)) return res.status(404).json({ error: "File not found on disk." });

    let audioPath = filePath;

    if (isVideo) {
      const hasFfmpeg = await checkFfmpeg();
      if (!hasFfmpeg) {
        return res.status(500).json({
          error: "ffmpeg is not installed. Install it to enable video processing.",
          installHint: "Ubuntu: sudo apt install ffmpeg | macOS: brew install ffmpeg",
        });
      }
      tempAudioPath = `${process.cwd()}/${STORAGE_PATH}/tmp_audio_${fileId}.mp3`;
      await execAsync(`ffmpeg -i "${filePath}" -vn -ar 16000 -ac 1 -b:a 128k -y "${tempAudioPath}"`);
      audioPath = tempAudioPath;
    }

    const audioBuf = readFileSync(audioPath);
    const audioSizeMB = audioBuf.length / (1024 * 1024);
    if (audioSizeMB > 20) {
      return res.status(413).json({ error: `Audio is ${audioSizeMB.toFixed(1)}MB. Gemini inline limit is 20MB.` });
    }

    const audioBase64 = audioBuf.toString("base64");
    const audioMimeType = ext === ".wav" ? "audio/wav" : "audio/mp3";

    const transcriptPrompt = `Listen to this audio carefully. Transcribe it and include approximate timestamps every 30-60 seconds where the topic changes.

Return ONLY valid JSON in exactly this format (no markdown, no extra text):
{
  "fullTranscript": "Complete word-for-word transcription",
  "timestampNotes": [
    { "time": "0:00", "note": "Introduction topic" },
    { "time": "1:30", "note": "Topic changes to..." }
  ]
}`;

    const transcriptRaw = await askGemini(transcriptPrompt, audioBase64, audioMimeType);

    let transcriptData;
    try {
      transcriptData = JSON.parse(transcriptRaw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim());
    } catch {
      transcriptData = { fullTranscript: transcriptRaw.trim(), timestampNotes: [] };
    }

    const { fullTranscript, timestampNotes = [] } = transcriptData;
    const summary = await askGemini(`Write a clear 3-5 sentence summary of this transcript:\n\n${fullTranscript.slice(0, 6000)}`);

    file.transcription = fullTranscript;
    file.timestampNotes = timestampNotes.map((t) => ({ time: t.time || "0:00", note: t.note || "" }));
    file.videoNotesGeneratedAt = new Date();
    file.aiNotes = {
      ...(file.aiNotes?.toObject ? file.aiNotes.toObject() : (file.aiNotes || {})),
      summary: summary.trim(),
    };
    await file.save();

    if (tempAudioPath && existsSync(tempAudioPath)) unlinkSync(tempAudioPath);

    res.json({
      fileId,
      fileName: file.name,
      summary: summary.trim(),
      transcription: fullTranscript,
      timestampNotes: file.timestampNotes,
      storedAt: new Date(),
    });
  } catch (err) {
    if (tempAudioPath && existsSync(tempAudioPath)) {
      try { unlinkSync(tempAudioPath); } catch (_) {}
    }
    next(err);
  }
};

export const getVideoNotes = async (req, res, next) => {
  const { fileId } = req.params;
  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id })
      .select("name extension transcription timestampNotes aiNotes")
      .lean();
    if (!file) return res.status(404).json({ error: "File not found!" });

    const hasVideoNotes = file.transcription || file.timestampNotes?.length > 0;
    if (!hasVideoNotes) {
      return res.status(404).json({ error: "No video notes stored yet. Use POST /ai/video-notes/:fileId.", hasVideoNotes: false });
    }

    res.json({
      fileId,
      fileName: file.name,
      summary: file.aiNotes?.summary || null,
      transcription: file.transcription,
      timestampNotes: file.timestampNotes,
      hasVideoNotes: true,
    });
  } catch (err) {
    next(err);
  }
};

export const applyAISuggestedName = async (req, res, next) => {
  const { fileId } = req.params;
  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });
    if (!file.aiSuggestedName) return res.status(400).json({ error: "No AI suggested name. Run /ai/process first." });

    file.name = `${file.aiSuggestedName}${file.extension}`;
    await file.save();
    res.json({ message: "File renamed using AI suggestion.", newName: file.name });
  } catch (err) {
    next(err);
  }
};

export const getAIMeta = async (req, res, next) => {
  const { fileId } = req.params;
  try {
    const file = await File.findOne({ _id: fileId, userId: req.user._id })
      .select("name aiSummary aiTags aiSuggestedName aiNotes transcription timestampNotes")
      .lean();
    if (!file) return res.status(404).json({ error: "File not found!" });
    res.json(file);
  } catch (err) {
    next(err);
  }
};
