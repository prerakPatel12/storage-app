import Directory from "../models/directoryModel.js";
import File from "../models/fileModel.js";
import User from "../models/userModel.js";
import mongoose, { Types } from "mongoose";
import { rm } from "fs/promises";
import Session from "../models/sessionModel.js";
import OTP from "../models/otpModel.js";

export const register = async (req, res, next) => {
  const { name, email, password, otp } = req.body;
  const otpRecord = await OTP.findOne({ email, otp });

  if (!otpRecord) {
    return res.status(400).json({ error: "Invalid or Expired OTP!" });
  }

  await otpRecord.deleteOne();

  const session = await mongoose.startSession();

  try {
    const rootDirId = new Types.ObjectId();
    const userId = new Types.ObjectId();

    await session.startTransaction();

    await Directory.insertOne(
      {
        _id: rootDirId,
        name: `root-${email}`,
        parentDirId: null,
        userId,
      },
      { session }
    );

    await User.insertOne(
      {
        _id: userId,
        name,
        email,
        password,
        rootDirId,
      },
      { session }
    );

    await session.commitTransaction();

    res.status(201).json({ message: "User Registered" });
  } catch (err) {
    await session.abortTransaction();
    console.log(err);
    if (err.code === 121) {
      res
        .status(400)
        .json({ error: "Invalid input, please enter valid details" });
    } else if (err.code === 11000) {
      if (err.keyValue.email) {
        return res.status(409).json({
          error: "This email already exists",
          message:
            "A user with this email address already exists. Please try logging in or use a different email.",
        });
      }
    } else {
      next(err);
    }
  }
};

export const login = async (req, res, next) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(404).json({ error: "Invalid Credentials" });
  }

  if (user.deleted) {
    return res.status(403).json({ error: 'Your account has been deleted. Contact app owner' })
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    return res.status(404).json({ error: "Invalid Credentials" });
  }

  const allSessions = await Session.find({ userId: user.id });

  if (allSessions.length >= 2) {
    await allSessions[0].deleteOne();
  }

  const session = await Session.create({ userId: user._id });

  res.cookie("sid", session.id, {
    httpOnly: true,
    signed: true,
    maxAge: 60 * 1000 * 60 * 24 * 7,
  });
  res.json({ message: "logged in" });
};

export const getAllUsers = async (req, res) => {
  const allUsers = await User.find({ deleted: false }).lean();
  const allSessions = await Session.find().lean();
  const allSessionsUserId = allSessions.map(({ userId }) => userId.toString());
  const allSessionsUserIdSet = new Set(allSessionsUserId);

  const transformedUsers = allUsers.map(({ _id, name, email }) => ({
    id: _id,
    name,
    email,
    isLoggedIn: allSessionsUserIdSet.has(_id.toString()),
  }));
  res.status(200).json(transformedUsers);
};

export const getCurrentUser = (req, res) => {
  res.status(200).json({
    name: req.user.name,
    email: req.user.email,
    picture: req.user.picture,
    role: req.user.role
  });
};

export const logout = async (req, res) => {
  const { sid } = req.signedCookies;
  await Session.findByIdAndDelete(sid);
  res.clearCookie("sid");
  res.status(204).end();
};

export const logoutById = async (req, res, next) => {
  const { userId } = req.params
  const runningUser = req.user
  const findUser = await User.findById(userId)
  try {
    if (findUser.role === "Admin" && runningUser.role === "Manager") {
      return res.status(403).json({ error: 'You Dont Have Permision' })
    }
    await Session.deleteMany({ userId })
    res.status(204).end();
  } catch (err) {
    next(err)
  }
}

export const deleteUser = async (req, res, next) => {
  const { userId } = req.params
  try {
    if (req.user._id.toString() === userId) {
      res.status(403).json({ error: 'You cannot delete yourself.' })
    }
    await Session.deleteOne({ userId })
    await User.findByIdAndUpdate(userId, { deleted: true })
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export const logoutAll = async (req, res) => {
  const { sid } = req.signedCookies;
  const session = await Session.findById(sid);
  await Session.deleteMany({ userId: session.userId });
  res.clearCookie("sid");
  res.status(204).end();
};

export const hardDeleteUser = async (req, res, next) => {
  const { userId } = req.params
  const session = await mongoose.startSession()

  try {
    await session.startTransaction()

    await Session.deleteOne({ userId }, { session })

    await Directory.deleteMany({ userId }, { session })

    await User.findByIdAndDelete(userId, { session })

    const files = await File.find({ userId })
    console.log(files);

    for (const { _id, extension } of files) {
      await rm(`./storage/${_id.toString()}${extension}`);
    }

    await File.deleteMany({ userId }, { session })

    await session.commitTransaction()
    res.status(201).json({ message: "User deleted successfully" });

  } catch (err) {
    await session.abortTransaction()
    next(err)
  } finally {
    session.endSession();
  }
};

export const recoverUser = async (req, res, next) => {
  const { userId } = req.params;

  
  if (req.user.role !== 'Owner') {
    return res.status(403).json({ error: 'Only Owner can recover deleted users.' });
  }

  try {
    await User.findByIdAndUpdate(userId, { deleted: false });
    res.status(200).json({ message: 'User recovered successfully.' });
  } catch (err) {
    next(err);
  }
};

export const getDeletedUsers = async (req, res, next) => {
  
  if (req.user.role !== 'Owner') {
    return res.status(403).json({ error: 'Only Owner can view deleted users.' });
  }

  try {
    const deletedUsers = await User.find({ deleted: true }).lean();
    const transformedUsers = deletedUsers.map(({ _id, name, email, role }) => ({
      id: _id,
      name,
      email,
      role,
    }));
    res.status(200).json(transformedUsers);
  } catch (err) {
    next(err);
  }
};

export const changeUserRole = async (req, res, next) => {
  const { userId } = req.params;
  const { role } = req.body;

  
  if (req.user._id.toString() === userId) {
    return res.status(403).json({ error: 'You cannot change your own role.' });
  }

  
  const allowedRoles = ['Manager', 'User'];
  if (req.user.role === 'Owner' || req.user.role === 'Admin') {
    allowedRoles.push('Admin');
  }

  if (!allowedRoles.includes(role)) {
    return res.status(403).json({ error: `You cannot assign the role: ${role}` });
  }

  try {
    await User.findByIdAndUpdate(userId, { role });
    res.status(200).json({ message: `Role updated to ${role}` });
  } catch (err) {
    next(err);
  }
};

export const setPassword = async (req, res, next) => {
  const { password } = req.body;

  if (!password || password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }

  try {
    
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    user.password = password; 
    await user.save();

    res.status(200).json({ message: 'Password set successfully. You can now log in with email and password.' });
  } catch (err) {
    next(err);
  }
};
