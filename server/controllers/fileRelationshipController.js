import File from "../models/fileModel.js";

export const getRelatedFiles = async (req, res, next) => {
  const { id } = req.params;
  try {
    const file = await File.findOne({ _id: id, userId: req.user._id })
      .populate("relatedFileIds", "name extension size createdAt")
      .lean();

    if (!file) return res.status(404).json({ error: "File not found!" });
    res.json({ relatedFiles: file.relatedFileIds || [] });
  } catch (err) {
    next(err);
  }
};

export const analyzeAndLinkRelated = async (req, res, next) => {
  const { id } = req.params;
  try {
    const file = await File.findOne({ _id: id, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });

    
    const allFiles = await File.find({ userId: req.user._id, _id: { $ne: id } })
      .select("name extension aiTags")
      .lean();

    const baseName = file.name.replace(file.extension, "").toLowerCase();
    const fileTags = new Set(file.aiTags.map((t) => t.toLowerCase()));

    const related = allFiles.filter((f) => {
      const fBase = f.name.replace(f.extension, "").toLowerCase();
      
      const fileWords = new Set(baseName.split(/[\s_\-\.]+/));
      const otherWords = fBase.split(/[\s_\-\.]+/);
      const sharedWords = otherWords.filter((w) => w.length > 3 && fileWords.has(w));

      
      const otherTags = (f.aiTags || []).map((t) => t.toLowerCase());
      const sharedTags = otherTags.filter((t) => fileTags.has(t));

      return sharedWords.length > 0 || sharedTags.length > 0;
    });

    file.relatedFileIds = related.map((f) => f._id);
    await file.save();

    res.json({
      message: `Found ${related.length} related file(s).`,
      relatedFiles: related.map((f) => ({ _id: f._id, name: f.name, extension: f.extension })),
    });
  } catch (err) {
    next(err);
  }
};

export const manuallyLinkFile = async (req, res, next) => {
  const { id } = req.params;
  const { relatedFileId } = req.body;

  try {
    const file = await File.findOne({ _id: id, userId: req.user._id });
    if (!file) return res.status(404).json({ error: "File not found!" });

    const relatedFile = await File.findOne({ _id: relatedFileId, userId: req.user._id });
    if (!relatedFile) return res.status(404).json({ error: "Related file not found!" });

    if (!file.relatedFileIds.includes(relatedFileId)) {
      file.relatedFileIds.push(relatedFileId);
      await file.save();
    }

    res.json({ message: "Files linked successfully." });
  } catch (err) {
    next(err);
  }
};

export const unlinkFile = async (req, res, next) => {
  const { id, relatedId } = req.params;
  try {
    await File.updateOne(
      { _id: id, userId: req.user._id },
      { $pull: { relatedFileIds: relatedId } }
    );
    res.json({ message: "File unlinked." });
  } catch (err) {
    next(err);
  }
};
