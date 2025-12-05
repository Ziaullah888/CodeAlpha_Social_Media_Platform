const express = require("express");
const upload = require("../middleware/avatar");
const auth = require("../middleware/auth");
const optionalAuth = require("../middleware/optionalAuth");
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  getUserFollowers,
  getUserFollowing,
  followUser,
  unfollowUser,
} = require("../controller/userController");

router.get("/:id/followers", getUserFollowers);
router.get("/:id/following", getUserFollowing);

router.post("/:id/follow", auth, followUser);
router.delete("/:id/follow", auth, unfollowUser);

router.get("/:id", optionalAuth, getUserProfile);

router.put("/:id", auth, upload.single("avatar"), updateUserProfile);

module.exports = router;
