const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const upload = require('../middleware/post')
const {
  createPost,
  getPosts,
  getSinglePost,
  deletePost,
  updatePost,
  toggleLike,
} = require("../controller/postController");

router.post("/", auth, upload.single("image"), createPost);

router.get("/", auth, getPosts);

router.get("/:id", getSinglePost);

router.put("/:id", auth, updatePost);

router.delete("/:id", auth, deletePost);

router.post("/:id/likes", auth, toggleLike);

module.exports = router;
