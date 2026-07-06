const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");

const authMiddleware = require("../middleware/authMiddleware");
const { isAdmin } = require("../middleware/adminMiddleware");


// GET semua kategori (public, bisa diakses saat buat laporan)
router.get("/", authMiddleware, categoryController.getCategories);

// GET kategori paling aktif (untuk stats dashboard)
router.get("/most-active", authMiddleware, isAdmin, categoryController.getMostActiveCategory);

// GET detail kategori by ID
router.get("/:id", authMiddleware, categoryController.getCategoryById);

// POST buat kategori baru (admin only)
router.post("/", authMiddleware, isAdmin, categoryController.createCategory);

// DELETE hapus kategori (admin only)
router.delete("/:id", authMiddleware, isAdmin, categoryController.deleteCategory);


module.exports = router;