const router = require("express").Router();

const {
  register,
  login,
  getProfile,
  updateProfile,
  updatePassword,
  deleteAccount,
  getAllUsers,
  updateUserRole,
  deleteUser,
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/adminMiddleware");

// ======================
// PUBLIC ROUTES
// ======================
router.post("/register", register);
router.post("/login", login);

// ======================
// PROTECTED ROUTES
// ======================
router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, updateProfile);
router.put("/password", authMiddleware, updatePassword);
router.delete("/account", authMiddleware, deleteAccount);

// ======================
// SUPERADMIN ROUTES
// ======================
router.get("/users", authMiddleware, isAdmin, getAllUsers);
router.put("/users/:id/role", authMiddleware, isAdmin, updateUserRole);
router.delete("/users/:id", authMiddleware, isAdmin, deleteUser);

module.exports = router;