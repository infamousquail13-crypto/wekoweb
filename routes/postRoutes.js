const express = require("express");
const router = express.Router();
const Post = require("../models/Post");
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ✅ Ensure uploads directory exists
const uploadDir = "uploads/posts";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only images and documents are allowed"));
  },
});

router.use(authMiddleware);

// =====================
// Get posts for a class
// =====================
router.get("/:classId", async (req, res) => {
  try {
    const posts = await Post.find({ classId: req.params.classId })
      .populate("author", "fullName email profileImage")
      .populate("comments.user", "fullName email profileImage")
      .sort({ createdAt: -1 });

    console.log("✅ Fetched", posts.length, "posts with attachments");
    res.json(posts);
  } catch (err) {
    console.error("Error fetching posts:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// =====================
// Create a post with attachments
// =====================
router.post("/:classId", upload.array("attachments", 5), async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { content } = req.body;

    console.log("📝 Creating post with", req.files?.length || 0, "attachments");

    const attachments =
      req.files?.map((file) => ({
        filename: file.originalname,
        path: `/uploads/posts/${file.filename}`,
        mimetype: file.mimetype,
        size: file.size,
      })) || [];

    const newPost = new Post({
      classId: req.params.classId,
      author: userId,
      content: content || "",
      attachments,
    });

    await newPost.save();
    await newPost.populate("author", "fullName email profileImage");

    console.log("✅ Post created with", attachments.length, "attachments");
    res.status(201).json(newPost);
  } catch (err) {
    console.error("Error creating post:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// =====================
// Edit a post
// =====================
router.put("/:postId", upload.array("attachments", 5), async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { content } = req.body;

    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.author.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    post.content = content || post.content;

    if (req.files && req.files.length > 0) {
      const newAttachments = req.files.map((file) => ({
        filename: file.originalname,
        path: `/uploads/posts/${file.filename}`,
        mimetype: file.mimetype,
        size: file.size,
      }));
      post.attachments = [...post.attachments, ...newAttachments];
    }

    await post.save();
    await post.populate("author", "fullName email profileImage");

    console.log("✅ Post updated");
    res.json(post);
  } catch (err) {
    console.error("Error updating post:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// =====================
// Delete a post
// =====================
router.delete("/:postId", async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (post.author.toString() !== userId.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Delete associated files
    post.attachments?.forEach((att) => {
      const filePath = path.join(__dirname, "..", att.path);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });

    await Post.findByIdAndDelete(req.params.postId);
    res.json({ message: "Post deleted" });
  } catch (err) {
    console.error("Error deleting post:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// =====================
// Add a reaction
// =====================
router.post("/:postId/reaction", async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { emoji } = req.body;

    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const existingReaction = post.reactions.find(
      (r) => r.user.toString() === userId.toString() && r.emoji === emoji
    );

    if (existingReaction) {
      post.reactions = post.reactions.filter(
        (r) => !(r.user.toString() === userId.toString() && r.emoji === emoji)
      );
    } else {
      post.reactions.push({ user: userId, emoji });
    }

    await post.save();
    res.json(post);
  } catch (err) {
    console.error("Error adding reaction:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// =====================
// Add a comment
// =====================
router.post("/:postId/comment", async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { text } = req.body;

    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.comments.push({
      user: userId,
      text,
      createdAt: new Date(),
    });

    await post.save();
    await post.populate("comments.user", "fullName email profileImage");

    res.json(post);
  } catch (err) {
    console.error("Error adding comment:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// =====================
// Delete a comment
// =====================
router.delete("/:postId/comment/:commentId", async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { postId, commentId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    // Teacher can delete any comment, user can delete own comment
    const isTeacher = req.user?.role === "teacher";
    const isOwner = comment.user.toString() === userId.toString();

    if (!isTeacher && !isOwner) {
      return res.status(403).json({ message: "Not authorized" });
    }

    post.comments.pull(commentId);
    await post.save();

    res.json({ message: "Comment deleted" });
  } catch (err) {
    console.error("Error deleting comment:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
