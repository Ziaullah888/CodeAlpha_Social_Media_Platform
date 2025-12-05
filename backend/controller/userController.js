const User = require("../models/userModel");

const buildProfileResponse = (userDoc, viewerId) => {
  const user = userDoc.toObject();
  const followers = user.followers || [];
  const following = user.following || [];
  const viewerString = viewerId ? viewerId.toString() : undefined;

  return {
    id: user._id,
    name: user.name,
    username: user.username,
    bio: user.bio,
    avatar: user.avatar,
    followersCount: followers.length,
    followingCount: following.length,
    isSelf: viewerString
      ? user._id.toString() === viewerString
      : false,
    isFollowing: viewerString
      ? followers.some(
          (followerId) => followerId.toString() === viewerString
        )
      : false,
  };
};

const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(buildProfileResponse(user, req.viewerId || req.user?.id));
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

const updateUserProfile = async (req, res) => {
  try {
    if (req.user.id !== req.params.id) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const updatedData = {};
    if (typeof req.body.name === "string" && req.body.name.trim()) {
      updatedData.name = req.body.name.trim();
    }
    if (typeof req.body.bio === "string") {
      updatedData.bio = req.body.bio;
    }

    if (req.file) {
      updatedData.avatar = `/uploads/avatars/${req.file.filename}`;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updatedData },
      { new: true }
    ).select("-password");

    res.json(buildProfileResponse(updatedUser, req.user.id));
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

const getUserFollowers = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate(
      "followers",
      "name avatar username"
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user.followers);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

const getUserFollowing = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate(
      "following",
      "name avatar username"
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user.following);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

const followUser = async (req, res) => {
  try {
    const targetId = req.params.id;
    const currentUserId = req.user.id;

    if (targetId === currentUserId) {
      return res
        .status(400)
        .json({ message: "You cannot follow yourself" });
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(currentUserId),
      User.findById(targetId),
    ]);

    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const alreadyFollowing = targetUser.followers.some(
      (followerId) => followerId.toString() === currentUserId
    );

    if (alreadyFollowing) {
      return res.status(400).json({ message: "Already following user" });
    }

    targetUser.followers.push(currentUserId);
    currentUser.following.push(targetId);

    await Promise.all([targetUser.save(), currentUser.save()]);

    res.json({
      message: "User followed",
      followersCount: targetUser.followers.length,
      followingCount: currentUser.following.length,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

const unfollowUser = async (req, res) => {
  try {
    const targetId = req.params.id;
    const currentUserId = req.user.id;

    if (targetId === currentUserId) {
      return res
        .status(400)
        .json({ message: "You cannot unfollow yourself" });
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(currentUserId),
      User.findById(targetId),
    ]);

    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const wasFollowing = targetUser.followers.some(
      (followerId) => followerId.toString() === currentUserId
    );

    if (!wasFollowing) {
      return res.status(400).json({ message: "You are not following user" });
    }

    targetUser.followers = targetUser.followers.filter(
      (followerId) => followerId.toString() !== currentUserId
    );
    currentUser.following = currentUser.following.filter(
      (followingId) => followingId.toString() !== targetId
    );

    await Promise.all([targetUser.save(), currentUser.save()]);

    res.json({
      message: "User unfollowed",
      followersCount: targetUser.followers.length,
      followingCount: currentUser.following.length,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  getUserFollowers,
  getUserFollowing,
  followUser,
  unfollowUser,
};
