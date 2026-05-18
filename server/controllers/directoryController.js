import { rm } from "fs/promises";
import Directory from "../models/directoryModel.js";
import File from "../models/fileModel.js";
import User from "../models/userModel.js";

export const getDirectory = async (req, res) => {
  const user = req.user;
  const role = user.role;

  if (user.deleted) {
    return res.status(403).json({ error: 'Your account has been deleted. Contact app owner' })
  }
  const _id = req.params.id || user.rootDirId.toString();

  
  let query = { _id };
  if (role !== "Owner" && role !== "Admin") {
    query = { _id, userId: user._id }; 
  }

  const directoryData = await Directory.findOne(query).lean();
  if (!directoryData) {
    return res
      .status(404)
      .json({ error: "Directory not found or you do not have access to it!" });
  }

  const files = await File.find({ parentDirId: directoryData._id }).lean();
  const directories = await Directory.find({ parentDirId: _id }).lean();
  return res.status(200).json({
    ...directoryData,
    files: files.map((dir) => ({ ...dir, id: dir._id })),
    directories: directories.map((dir) => ({ ...dir, id: dir._id })),
  });
};

export const createDirectory = async (req, res, next) => {
  const user = req.user;
  if (user.deleted) {
    return res.status(403).json({ error: 'Your account has been deleted. Contact app owner' })
  }

  const parentDirId = req.params.parentDirId || user.rootDirId.toString();
  const dirname = req.headers.dirname || "New Folder";
  try {
    const parentDir = await Directory.findOne({
      _id: parentDirId,
    }).lean();

    if (!parentDir)
      return res
        .status(404)
        .json({ message: "Parent Directory Does not exist!" });

    
    if (user.role === "Admin" && parentDir.userId.toString() !== user._id.toString()) {
      return res.status(403).json({ error: "Admin can only view other users' directories, not create inside them." });
    }

    await Directory.insertOne({
      name: dirname,
      parentDirId,
      userId: user._id,
    });

    return res.status(201).json({ message: "Directory Created!" });
  } catch (err) {
    if (err.code === 121) {
      res
        .status(400)
        .json({ error: "Invalid input, please enter valid details" });
    } else {
      next(err);
    }
  }
};

export const renameDirectory = async (req, res, next) => {
  const user = req.user;
  if (user.deleted) {
    return res.status(403).json({ error: 'Your account has been deleted. Contact app owner' })
  }
  const { id } = req.params;
  const { newDirName } = req.body;

  
  let query = { _id: id, userId: user._id };
  if (user.role === "Owner") {
    query = { _id: id }; 
  }

  const dir = await Directory.findOne(query).lean();

  if (!dir) {
    return res.status(404).json({ error: "Directory not found!" });
  }

  
  if (user.role === "Admin" && dir.userId.toString() !== user._id.toString()) {
    return res.status(403).json({ error: "Admin can only view other users' directories, not rename them." });
  }

  try {
    await Directory.findOneAndUpdate({ _id: id }, { name: newDirName });
    res.status(200).json({ message: "Directory Renamed!" });
  } catch (err) {
    next(err);
  }
};

export const deleteDirectory = async (req, res, next) => {
  const { id } = req.params;
  const user = req.user;

  
  let query = { _id: id, userId: user._id };
  if (user.role === "Owner") {
    query = { _id: id }; 
  }

  try {
    const directoryData = await Directory.findOne(query)
      .select("_id userId")
      .lean();

    if (!directoryData) {
      return res.status(404).json({ error: "Directory not found!" });
    }

    
    if (user.role === "Admin" && directoryData.userId.toString() !== user._id.toString()) {
      return res.status(403).json({ error: "Admin can only view other users' directories, not delete them." });
    }

    async function getDirectoryContents(id) {
      let files = await File.find({ parentDirId: id })
        .select("extension")
        .lean();
      let directories = await Directory.find({ parentDirId: id })
        .select("_id")
        .lean();

      for (const { _id } of directories) {
        const { files: childFiles, directories: childDirectories } =
          await getDirectoryContents(_id);

        files = [...files, ...childFiles];
        directories = [...directories, ...childDirectories];
      }

      return { files, directories };
    }

    const { files, directories } = await getDirectoryContents(id);

    for (const { _id, extension } of files) {
      await rm(`./storage/${_id.toString()}${extension}`);
    }

    await File.deleteMany({
      _id: { $in: files.map(({ _id }) => _id) },
    });

    await Directory.deleteMany({
      _id: { $in: [...directories.map(({ _id }) => _id), id] },
    });
  } catch (err) {
    next(err);
  }
  return res.json({ message: "Files deleted successfully" });
};
