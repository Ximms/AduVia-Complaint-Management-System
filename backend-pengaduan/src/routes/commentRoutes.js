const express = require("express");

const router = express.Router();


// ======================
// MIDDLEWARE
// ======================
const authMiddleware = require(
  "../middleware/authMiddleware"
);


// ======================
// CONTROLLER
// ======================
const commentController = require(
  "../controllers/commentController"
);


// ======================
// CREATE COMMENT
// ======================
router.post(
  "/",
  authMiddleware,
  commentController.createComment
);


// ======================
// DELETE COMMENT
// ======================
router.delete(
  "/:id",
  authMiddleware,
  commentController.deleteComment
);


// ======================
// GET COMMENTS
// ======================
router.get(
  "/:report_id",
  commentController.getComments
);


module.exports = router;