import crypto from "crypto";
import User from "../models/userModel.js";
import Share from "../models/shareModel.js";

const DEFAULT_EXPIRY_HOURS = parseInt(process.env.DEFAULT_SHARE_EXPIRY_HOURS || "24");

async function getOrCreateShare(resourceId, resourceType, ownerId) {
  let share = await Share.findOne({ resourceId, resourceType });
  if (!share) {
    share = await Share.create({ resourceId, resourceType, ownerId, sharedWith: [] });
  }
  return share;
}

function isExpired(share) {
  return share.expiresAt && new Date() > share.expiresAt;
}

export const shareWithEmail = async (req, res, next) => {
  const { resourceId, resourceType } = req.params;
  const { email, permission } = req.body;

  if (!["viewer", "editor"].includes(permission)) {
    return res.status(400).json({ error: 'Permission must be "viewer" or "editor".' });
  }

  try {
    const targetUser = await User.findOne({ email }).lean();
    if (!targetUser) return res.status(404).json({ error: `No user found with email: ${email}` });
    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: "You cannot share a resource with yourself." });
    }

    const share = await getOrCreateShare(resourceId, resourceType, req.user._id);
    const existing = share.sharedWith.find((s) => s.userId.toString() === targetUser._id.toString());
    if (existing) {
      existing.permission = permission;
    } else {
      share.sharedWith.push({ userId: targetUser._id, permission });
    }
    await share.save();
    res.status(200).json({ message: `Shared with ${email} as ${permission}.` });
  } catch (err) {
    next(err);
  }
};

export const generateShareLink = async (req, res, next) => {
  const { resourceId, resourceType } = req.params;
  const { permission = "viewer", expiryHours, isPublic = false } = req.body;

  if (!["viewer", "editor"].includes(permission)) {
    return res.status(400).json({ error: 'Permission must be "viewer" or "editor".' });
  }

  try {
    const share = await getOrCreateShare(resourceId, resourceType, req.user._id);
    share.linkToken = crypto.randomBytes(24).toString("hex");
    share.linkPermission = permission;
    share.isPublic = isPublic;

    
    const hours = expiryHours !== undefined ? parseInt(expiryHours) : DEFAULT_EXPIRY_HOURS;
    share.expiresAt = hours === 0 ? null : new Date(Date.now() + hours * 60 * 60 * 1000);

    await share.save();

    res.status(200).json({
      message: "Share link created.",
      linkToken: share.linkToken,
      permission,
      isPublic,
      expiresAt: share.expiresAt,
    });
  } catch (err) {
    next(err);
  }
};

export const accessViaLink = async (req, res, next) => {
  const { linkToken } = req.params;
  try {
    const share = await Share.findOne({ linkToken }).lean();
    if (!share) return res.status(404).json({ error: "Invalid or expired share link." });

    if (isExpired(share)) {
      return res.status(410).json({ error: "This share link has expired." });
    }

    res.status(200).json({
      resourceId: share.resourceId,
      resourceType: share.resourceType,
      permission: share.linkPermission,
      isPublic: share.isPublic,
      expiresAt: share.expiresAt,
    });
  } catch (err) {
    next(err);
  }
};

export const getShareInfo = async (req, res, next) => {
  const { resourceId, resourceType } = req.params;
  try {
    const share = await Share.findOne({ resourceId, resourceType })
      .populate("sharedWith.userId", "name email")
      .lean();

    if (!share) {
      return res.status(200).json({ sharedWith: [], linkToken: null, linkPermission: null, expiresAt: null });
    }

    const expired = isExpired(share);

    res.status(200).json({
      sharedWith: share.sharedWith.map((s) => ({
        userId: s.userId?._id,
        name: s.userId?.name,
        email: s.userId?.email,
        permission: s.permission,
      })),
      linkToken: expired ? null : share.linkToken,
      linkPermission: share.linkPermission,
      isPublic: share.isPublic,
      expiresAt: share.expiresAt,
      expired,
    });
  } catch (err) {
    next(err);
  }
};

export const updatePermission = async (req, res, next) => {
  const { resourceId, resourceType, userId } = req.params;
  const { permission } = req.body;

  if (!["viewer", "editor"].includes(permission)) {
    return res.status(400).json({ error: 'Permission must be "viewer" or "editor".' });
  }

  try {
    const share = await Share.findOne({ resourceId, resourceType });
    if (!share) return res.status(404).json({ error: "Share record not found." });

    const entry = share.sharedWith.find((s) => s.userId.toString() === userId);
    if (!entry) return res.status(404).json({ error: "User does not have access to this resource." });

    entry.permission = permission;
    await share.save();
    res.status(200).json({ message: `Permission updated to ${permission}.` });
  } catch (err) {
    next(err);
  }
};

export const revokeAccess = async (req, res, next) => {
  const { resourceId, resourceType, userId } = req.params;
  try {
    const share = await Share.findOne({ resourceId, resourceType });
    if (!share) return res.status(404).json({ error: "Share record not found." });

    share.sharedWith = share.sharedWith.filter((s) => s.userId.toString() !== userId);
    await share.save();
    res.status(200).json({ message: "Access revoked." });
  } catch (err) {
    next(err);
  }
};

export const revokeLink = async (req, res, next) => {
  const { resourceId, resourceType } = req.params;
  try {
    const share = await Share.findOne({ resourceId, resourceType });
    if (!share) return res.status(404).json({ error: "Share record not found." });

    share.linkToken = null;
    share.expiresAt = null;
    await share.save();
    res.status(200).json({ message: "Share link revoked." });
  } catch (err) {
    next(err);
  }
};
