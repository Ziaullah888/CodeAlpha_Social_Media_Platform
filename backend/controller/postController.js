const postModel = require("../models/postModel");
const Comment = require("../models/commentModel");

const formatPost = (postDoc, currentUserId) => {
  const post = postDoc.toObject();
  const likesArray = post.likes || [];
  const likesAsString = likesArray.map((id) => id.toString());
  return {
    ...post,
    likesCount: likesArray.length,
    likedByCurrentUser: currentUserId
      ? likesAsString.includes(currentUserId.toString())
      : false,
  };
};

exports.createPost = async (req, res) => {
  try {
    const { content, hashtags } = req.body;
    const image = req.file ? `/uploads/posts/${req.file.filename}` : null;

    const post = await postModel.create({
      user_id: req.user.id,
      content,
      image,
      hashtags: hashtags ? hashtags.split(",") : [],
    });

    await post.populate("user_id", "name username avatar");
    res.status(201).json(formatPost(post, req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPosts = async (req, res) => {
  try {
    const posts = await postModel
      .find()
      .populate("user_id", "name username avatar")
      .sort({ createdAt: -1 });

    const formatted = posts.map((post) => formatPost(post, req.user.id));
    res.status(200).json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSinglePost = async (req, res) => {
  try {
    const id = req.params.id;
    const post = await postModel
      .findById(id)
      .populate("user_id", "name username avatar");

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comments = await Comment.find({ post_id: id })
      .populate("user_id", "username avatar name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      ...formatPost(post, req.user?.id),
      comments,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updatePost = async (req, res) => {
  try {
    const { content, hashtags } = req.body;
    const post = await postModel
      .findOneAndUpdate(
        { _id: req.params.id, user_id: req.user.id },
        { content, hashtags: hashtags ? hashtags.split(",") : [] },
        { new: true }
      )
      .populate("user_id", "name username avatar");

    if (!post) return res.status(404).json({ message: "Post not found" });
    res.status(200).json(formatPost(post, req.user.id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const post = await postModel.findOneAndDelete({
      _id: req.params.id,
      user_id: req.user.id,
    });
    if (!post) return res.status(404).json({ message: "Post not found" });
    res.status(200).json({ message: "Post deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.toggleLike = async (req, res) => {
  try {
    const post = await postModel.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const userId = req.user.id;
    const alreadyLiked = post.likes.some(
      (likeId) => likeId.toString() === userId
    );

    if (alreadyLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.push(userId);
    }

    await post.save();

    res.json({
      liked: !alreadyLiked,
      likesCount: post.likes.length,
      postId: post._id,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
