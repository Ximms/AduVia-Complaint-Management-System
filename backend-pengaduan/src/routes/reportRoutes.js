const express = require("express");

const router = express.Router();


// ======================
// MIDDLEWARE
// ======================
const authMiddleware = require(
  "../middleware/authMiddleware"
);

const uploadMiddleware = require(
  "../middleware/uploadMiddleware"
);


// ======================
// CONTROLLER
// ======================
const reportController = require(
  "../controllers/reportController"
);


// ======================
// CREATE REPORT
// ======================
router.post(
  "/",
  authMiddleware,
  uploadMiddleware.single("image"),
  reportController.createReport
);


// ======================
// GET ALL REPORTS
// ======================
router.get(
  "/",
  reportController.getReports
);


// ======================
// GET DASHBOARD STATS
// ======================
router.get(
  "/stats",
  reportController.getDashboardStats
);


// ======================
// GET MY REPORTS
// ⚠️ Harus SEBELUM /:id
// supaya tidak tertangkap sebagai id
// ======================
router.get(
  "/my-reports",
  authMiddleware,
  reportController.getMyReports
);


// ======================
// GET DETAIL REPORT
// ======================
router.get(
  "/:id",
  reportController.getDetailReport
);


// ======================
// UPDATE STATUS
// ======================
router.put(
  "/status/:id",
  authMiddleware,
  reportController.updateStatus
);

// UPDATE REPORT (owner)
router.put(
  "/:id",
  authMiddleware,
  uploadMiddleware.single("image"),
  reportController.updateReport
);

// ======================
// DELETE REPORT
// ======================
router.delete(
  "/:id",
  authMiddleware,
  reportController.deleteReport
);


module.exports = router;