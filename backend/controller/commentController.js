const Comment = require("../models/commentModel");

exports.addComment = async (req, res) => {
  try {
    const { content } = req.body;
    const { postId } = req.params;

    let comment = await Comment.create({
      post_id: postId,  
      user_id: req.user.id,
      content,
    });

    comment = await comment.populate("user_id", "username avatar name");

    // Emit socket notification
    if (req.io) {
      req.io.to(postId).emit("newComment", comment);
    }

    res.status(201).json(comment);
  } catch (error) {
      console.log("ADD COMMENT ERROR:", error); 
    res.status(500).json({ message: error.message });
  }
};

exports.getCommentsByPost = async (req, res) => {
  try {
    const comments = await Comment.find({ post_id: req.params.postId })
      .populate("user_id", "username avatar")
      .sort({ createdAt: -1 });

    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteComment = async (req, res) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) return res.status(404).json({ message: "Comment not found" });

  if (comment.user_id.toString() !== req.user.id)
    return res.status(403).json({ message: "Not authorized" });

  await comment.deleteOne();

  res.json({ message: "Comment deleted" });
};
