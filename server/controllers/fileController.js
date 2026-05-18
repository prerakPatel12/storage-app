import { createWriteStream, statSync } from "fs";
import { rm } from "fs/promises";
import path from "path";
import bcrypt from "bcrypt";
import Directory from "../models/directoryModel.js";
import File from "../models/fileModel.js";
import Analytics from "../models/analyticsModel.js";

const STORAGE_PATH = process.env.STORAGE_PATH || "./storage";

export const uploadFile = async (req, res, next) => {
  const parentDirId = req.params.parentDirId || req.user.rootDirId;
  try {
    const parentDirData = await Directory.findOne({
      _id: parentDirId,
      userId: req.user._id,
    });

    if (!parentDirData) {
      return res.status(404).json({ error: "Parent directory not found!" });
    }

    const filename = decodeURIComponent(req.headers.filename || "untitled");
    const extension = path.extname(filename);
    const mimeType = req.headers["content-type"] || "application/octet-stream";

    const maxSize = parseInt(process.env.MAX_FILE_SIZE_MB || "100") * 1024 * 1024;
    const bodyBuffer = req.body;

    if (bodyBuffer && bodyBuffer.length > maxSize) {
      return res.status(413).json({ error: `File too large. Max ${process.env.MAX_FILE_SIZE_MB || 100}MB` });
    }

    const insertedFile = await File.create({
      extension,
      name: filename,
      parentDirId: parentDirData._id,
      userId: req.user._id,
      size: bodyBuffer ? bodyBuffer.length : 0,
      mimeType,
    });

    const fileId = insertedFile._id.toString();
    const fullFileName = `${fileId}${extension}`;
    const fileSavePath = `${STORAGE_PATH}/${fullFileName}`;

    if (Buffer.isBuffer(bodyBuffer)) {
      const writeStream = createWriteStream(fileSavePath);
      writeStream.write(bodyBuffer);
      writeStream.end();
      writeStream.on("finish", async () => {
        try {
          const stats = statSync(fileSavePath);
          await File.updateOne({ _id: insertedFile._id }, { size: stats.size });
        } catch (_) {}
        await Analytics.create({ userId: req.user._id, fileId: insertedFile._id, action: "upload" });
        return res.status(201).json({ message: "File Uploaded", fileId: insertedFile._id, filename });
      });
      writeStream.on("error", async () => {
        await File.deleteOne({ _id: insertedFile._id });
        return res.status(500).json({ message: "Could not save file" });
      });
    } else {
      const writeStream = createWriteStream(fileSavePath);
      req.pipe(writeStream);
      req.on("end", async () => {
        try {
          const stats = statSync(fileSavePath);
          await File.updateOne({ _id: insertedFile._id }, { size: stats.size });
        } catch (_) {}
        await Analytics.create({ userId: req.user._id, fileId: insertedFile._id, action: "upload" });
        return res.status(201).json({ message: "File Uploaded", fileId: insertedFile._id, filename });
      });
      req.on("error", async () => {
        await File.deleteOne({ _id: insertedFile._id });
        return res.status(500).json({ message: "Could not Upload File" });
      });
    }
  } catch (err) {
    next(err);
  }
};

export const getFile = async (req, res) => {
  const { id } = req.params;
  const role = req.user.role;

  let query = { _id: id, userId: req.user._id };
  if (role === "Owner" || role === "Admin") query = { _id: id };

  const fileData = await File.findOne(query).lean();
  if (!fileData) return res.status(404).json({ error: "File not found!" });

  if (fileData.isPasswordProtected) {
    const providedPassword = req.headers["x-file-password"] || req.query.password;
    if (!providedPassword) {
      return res.status(403).json({ error: "This file is password protected.", passwordRequired: true });
    }
    const valid = await bcrypt.compare(providedPassword, fileData.passwordHash);
    if (!valid) return res.status(403).json({ error: "Incorrect password." });
  }

  const filePath = `${process.cwd()}/${STORAGE_PATH}/${id}${fileData.extension}`;

  await File.updateOne({ _id: id }, { $inc: { openCount: 1 }, lastOpenedAt: new Date() });
  await Analytics.create({ userId: req.user._id, fileId: id, action: "open" });

  if (req.query.action === "download") {
    await Analytics.create({ userId: req.user._id, fileId: id, action: "download" });
    return res.download(filePath, fileData.name);
  }

  if (fileData.mimeType) res.type(fileData.mimeType);

  return res.sendFile(filePath, (err) => {
    if (!res.headersSent && err) {
      return res.status(404).json({ error: "File not found!" });
    }
  });
};

export const renameFile = async (req, res, next) => {
  const { id } = req.params;
  const role = req.user.role;

  let query = { _id: id, userId: req.user._id };
  if (role === "Owner") query = { _id: id };

  const file = await File.findOne(query);
  if (!file) return res.status(404).json({ error: "File not found!" });

  if (role === "Admin" && file.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: "Admin can only view files, not edit them." });
  }

  try {
    file.name = req.body.newFilename;
    await file.save();
    await Analytics.create({ userId: req.user._id, fileId: id, action: "rename" });
    return res.status(200).json({ message: "Renamed" });
  } catch (err) {
    next(err);
  }
};

export const deleteFile = async (req, res, next) => {
  const { id } = req.params;
  const role = req.user.role;

  let query = { _id: id, userId: req.user._id };
  if (role === "Owner") query = { _id: id };

  const file = await File.findOne(query).select("extension userId size");
  if (!file) return res.status(404).json({ error: "File not found!" });

  if (role === "Admin" && file.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ error: "Admin can only view files, not delete them." });
  }

  try {
    await rm(`${STORAGE_PATH}/${id}${file.extension}`).catch(() => {});
    await file.deleteOne();
    await Analytics.create({ userId: req.user._id, fileId: id, action: "delete" });
    return res.status(200).json({ message: "File Deleted Successfully" });
  } catch (err) {
    next(err);
  }
};

export const setFilePassword = async (req, res, next) => {
  const { id } = req.params;
  const { password } = req.body;

  try {
    const file = await File.findOne({ _id: id, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });

    if (!password) {
      file.passwordHash = null;
      file.isPasswordProtected = false;
      await file.save();
      return res.json({ message: "Password removed from file." });
    }

    file.passwordHash = await bcrypt.hash(password, 12);
    file.isPasswordProtected = true;
    await file.save();
    return res.json({ message: "File password set successfully." });
  } catch (err) {
    next(err);
  }
};

export const verifyFilePassword = async (req, res, next) => {
  const { id } = req.params;
  const { password } = req.body;

  try {
    const file = await File.findOne({ _id: id }).select("isPasswordProtected passwordHash");
    if (!file) return res.status(404).json({ error: "File not found!" });

    if (!file.isPasswordProtected) return res.json({ valid: true });

    const valid = await bcrypt.compare(password, file.passwordHash);
    return res.json({ valid });
  } catch (err) {
    next(err);
  }
};

export const getFileMeta = async (req, res, next) => {
  const { id } = req.params;
  try {
    const file = await File.findOne({ _id: id, userId: req.user._id })
      .select("-passwordHash")
      .lean();
    if (!file) return res.status(404).json({ error: "File not found!" });
    return res.json(file);
  } catch (err) {
    next(err);
  }
};

export const logTimeSpent = async (req, res, next) => {
  const { id } = req.params;
  const { seconds } = req.body;
  try {
    await File.updateOne(
      { _id: id, userId: req.user._id },
      { $inc: { totalTimeSpentSeconds: seconds || 0 } }
    );
    return res.json({ message: "Time logged." });
  } catch (err) {
    next(err);
  }
};
