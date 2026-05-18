import File from "../models/fileModel.js";

export const getStorageInfo = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [storageResult, fileTypeResult, totalFiles] = await Promise.all([
      
      File.aggregate([
        { $match: { userId } },
        { $group: { _id: null, totalBytes: { $sum: "$size" }, count: { $sum: 1 } } },
      ]),
      
      File.aggregate([
        { $match: { userId } },
        { $group: { _id: "$extension", count: { $sum: 1 }, totalBytes: { $sum: "$size" } } },
        { $sort: { count: -1 } },
      ]),
      File.countDocuments({ userId }),
    ]);

    const totalBytes = storageResult[0]?.totalBytes || 0;
    const maxBytes = (parseInt(process.env.MAX_STORAGE_GB || "5")) * 1024 * 1024 * 1024;

    res.json({
      totalFiles,
      totalBytes,
      totalMB: (totalBytes / (1024 * 1024)).toFixed(2),
      totalGB: (totalBytes / (1024 * 1024 * 1024)).toFixed(3),
      usagePercent: ((totalBytes / maxBytes) * 100).toFixed(1),
      maxBytes,
      fileTypeDistribution: fileTypeResult.map((t) => ({
        extension: t._id || "unknown",
        count: t.count,
        bytes: t.totalBytes,
        mb: (t.totalBytes / (1024 * 1024)).toFixed(2),
      })),
    });
  } catch (err) {
    next(err);
  }
};
