import express from "express";
import checkAuth, { checkNotRegularUser } from "../middlewares/authMiddleware.js";
import {
  deleteUser,
  getAllUsers,
  getCurrentUser,
  login,
  logout,
  logoutAll,
  logoutById,
  register,
  
  hardDeleteUser,
  recoverUser,
  getDeletedUsers,
  
  changeUserRole,
  
  setPassword,
} from "../controllers/userController.js";

const router = express.Router();

router.post("/user/register", register);

router.post("/user/login", login);

router.get("/user", checkAuth, getCurrentUser);

router.get(
  "/users",
  checkAuth,
  checkNotRegularUser,
  getAllUsers
);

router.post('/users/:userId/logout', checkAuth, checkNotRegularUser, logoutById)

router.delete('/users/:userId', checkAuth, checkNotRegularUser, deleteUser)

router.post("/user/logout", logout);
router.post("/user/logout-all", logoutAll);

router.delete('/users/:userId/hard', checkAuth, checkNotRegularUser, hardDeleteUser);

router.get('/users/deleted', checkAuth, checkNotRegularUser, getDeletedUsers);
router.post('/users/:userId/recover', checkAuth, checkNotRegularUser, recoverUser);

router.patch('/users/:userId/role', checkAuth, checkNotRegularUser, changeUserRole);

router.post('/user/set-password', checkAuth, setPassword);

export default router;
