import Analytics from "../models/analyticsModel.js";
import File from "../models/fileModel.js";

export const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    
    const mostOpened = await File.find({ userId })
      .sort({ openCount: -1 })
      .limit(5)
      .select("name extension openCount lastOpenedAt totalTimeSpentSeconds")
      .lean();

    
    const weeklyAnalytics = await Analytics.aggregate([
      { $match: { userId, date: { $gte: weekAgo } } },
      { $group: { _id: "$action", count: { $sum: 1 } } },
    ]);

    
    const dailyActivity = await Analytics.aggregate([
      { $match: { userId, action: "open", date: { $gte: weekAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    
    const timeSpentResult = await File.aggregate([
      { $match: { userId } },
      { $group: { _id: null, total: { $sum: "$totalTimeSpentSeconds" } } },
    ]);

    res.json({
      mostOpenedFiles: mostOpened,
      weeklyActivity: weeklyAnalytics,
      dailyActivity,
      totalTimeSpentSeconds: timeSpentResult[0]?.total || 0,
    });
  } catch (err) {
    next(err);
  }
};

export const logActivity = async (req, res, next) => {
  const { fileId, action, durationSeconds } = req.body;
  try {
    await Analytics.create({
      userId: req.user._id,
      fileId,
      action,
      durationSeconds: durationSeconds || 0,
    });

    if (durationSeconds) {
      await File.updateOne(
        { _id: fileId },
        { $inc: { totalTimeSpentSeconds: durationSeconds } }
      );
    }

    res.json({ message: "Activity logged." });
  } catch (err) {
    next(err);
  }
};

export const getWeeklyReport = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [uploads, downloads, opens, deletes] = await Promise.all([
      Analytics.countDocuments({ userId, action: "upload", date: { $gte: weekAgo } }),
      Analytics.countDocuments({ userId, action: "download", date: { $gte: weekAgo } }),
      Analytics.countDocuments({ userId, action: "open", date: { $gte: weekAgo } }),
      Analytics.countDocuments({ userId, action: "delete", date: { $gte: weekAgo } }),
    ]);

    const topFiles = await File.find({ userId })
      .sort({ openCount: -1 })
      .limit(3)
      .select("name openCount totalTimeSpentSeconds")
      .lean();

    res.json({
      period: { from: weekAgo, to: new Date() },
      summary: { uploads, downloads, opens, deletes },
      topFiles,
    });
  } catch (err) {
    next(err);
  }
};
