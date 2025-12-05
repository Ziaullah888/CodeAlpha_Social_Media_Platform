const express = require("express");
const auth = require("../middleware/auth");
const {
  addComment,
  getCommentsByPost,
  deleteComment,
} = require("../controller/commentController");
const router = express.Router();

router.post("/:postId", auth, addComment);

router.get("/:postId", auth, getCommentsByPost);

router.delete("/:id", auth, deleteComment);

module.exports = router;
