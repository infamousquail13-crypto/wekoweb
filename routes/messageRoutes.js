// routes/messageRoutes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/messages/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

router.use(authMiddleware);

// Models
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Class = require("../models/Class");
const User = require("../models/User");

// GET members of a class for messaging
router.get("/:classId/members", async (req, res) => {
  try {
    const { classId } = req.params;
    const userId = req.user?.id || req.user?._id;

    const classDoc = await Class.findById(classId)
      .populate("teacher", "fullName email profileImage")
      .populate("students", "fullName email profileImage");

    if (!classDoc) {
      return res.status(404).json({ message: "Class not found" });
    }

    // Return all members except current user
    const members = [classDoc.teacher, ...classDoc.students]
      .filter(m => m && m._id.toString() !== userId.toString());

    res.json(members);
  } catch (error) {
    console.error("Error fetching members:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET conversations for a class
router.get("/:classId/conversations", async (req, res) => {
  try {
    const { classId } = req.params;
    const userId = req.user?.id || req.user?._id;

    const conversations = await Conversation.find({
      classId,
      participants: userId
    })
      .populate("participants", "fullName email profileImage")
      .populate("lastMessage")
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (error) {
    console.error("Error fetching conversations:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// CREATE or GET 1-on-1 conversation
router.post("/:classId/conversation", async (req, res) => {
  try {
    const { classId } = req.params;
    const { recipientId } = req.body;
    const userId = req.user?.id || req.user?._id;

    // Check if conversation already exists
    let conversation = await Conversation.findOne({
      classId,
      isGroup: false,
      participants: { $all: [userId, recipientId] }
    }).populate("participants", "fullName email profileImage");

    if (!conversation) {
      conversation = new Conversation({
        classId,
        participants: [userId, recipientId],
        isGroup: false
      });
      await conversation.save();
      await conversation.populate("participants", "fullName email profileImage");
    }

    res.json(conversation);
  } catch (error) {
    console.error("Error creating conversation:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// CREATE group conversation
router.post("/:classId/group", async (req, res) => {
  try {
    const { classId } = req.params;
    const { groupName, participantIds } = req.body;
    const userId = req.user?.id || req.user?._id;

    if (!groupName || !participantIds || participantIds.length < 2) {
      return res.status(400).json({ 
        message: "Group name and at least 2 participants required" 
      });
    }

    const conversation = new Conversation({
      classId,
      participants: [userId, ...participantIds],
      isGroup: true,
      groupName,
      createdBy: userId
    });

    await conversation.save();
    await conversation.populate("participants", "fullName email profileImage");

    res.json(conversation);
  } catch (error) {
    console.error("Error creating group:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET messages in a conversation
router.get("/conversation/:conversationId/messages", async (req, res) => {
  try {
    const { conversationId } = req.params;

    const messages = await Message.find({ conversation: conversationId })
      .populate("sender", "fullName email profileImage")
      .sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// SEND text message
router.post("/conversation/:conversationId/message", async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, replyTo } = req.body;
    const userId = req.user?.id || req.user?._id;

    const message = new Message({
      conversation: conversationId,
      sender: userId,
      content,
      messageType: "text",
      replyTo: replyTo || null
    });

    await message.save();
    await message.populate("sender", "fullName email profileImage");

    // Update conversation last message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt: new Date()
    });

    // Emit socket event
    const io = req.app.get("io");
    io.to(`conversation:${conversationId}`).emit("message:new", message);

    res.status(201).json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// SEND file/image message
router.post("/conversation/:conversationId/file", upload.single("file"), async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { messageType } = req.body;
    const userId = req.user?.id || req.user?._id;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const message = new Message({
      conversation: conversationId,
      sender: userId,
      messageType: messageType || "file",
      fileUrl: `/uploads/messages/${file.filename}`,
      fileName: file.originalname
    });

    await message.save();
    await message.populate("sender", "fullName email profileImage");

    // Update conversation
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt: new Date()
    });

    // Emit socket event
    const io = req.app.get("io");
    io.to(`conversation:${conversationId}`).emit("message:new", message);

    res.status(201).json(message);
  } catch (error) {
    console.error("Error sending file:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// SEND voice message
router.post("/conversation/:conversationId/voice", upload.single("audio"), async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { duration } = req.body;
    const userId = req.user?.id || req.user?._id;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "No audio file uploaded" });
    }

    const message = new Message({
      conversation: conversationId,
      sender: userId,
      messageType: "audio",
      fileUrl: `/uploads/messages/${file.filename}`,
      fileName: "Voice message",
      duration: duration || 0
    });

    await message.save();
    await message.populate("sender", "fullName email profileImage");

    // Update conversation
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt: new Date()
    });

    // Emit socket event
    const io = req.app.get("io");
    io.to(`conversation:${conversationId}`).emit("message:new", message);

    res.status(201).json(message);
  } catch (error) {
    console.error("Error sending voice:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ADD reaction to message
router.post("/message/:messageId/reaction", async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;
    const userId = req.user?.id || req.user?._id;

    const message = await Message.findById(messageId);
    
    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    // Check if user already reacted with this emoji
    const existingReaction = message.reactions.find(
      r => r.user.toString() === userId.toString() && r.emoji === emoji
    );

    if (existingReaction) {
      // Remove reaction
      message.reactions = message.reactions.filter(
        r => !(r.user.toString() === userId.toString() && r.emoji === emoji)
      );
    } else {
      // Add reaction
      message.reactions.push({ user: userId, emoji });
    }

    await message.save();

    // Emit socket event
    const io = req.app.get("io");
    io.to(`conversation:${message.conversation}`).emit("message:reaction", {
      messageId,
      reactions: message.reactions
    });

    res.json(message);
  } catch (error) {
    console.error("Error adding reaction:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// MARK messages as read
router.post("/conversation/:conversationId/read", async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.id || req.user?._id;

    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: userId },
        readBy: { $ne: userId }
      },
      {
        $addToSet: { readBy: userId }
      }
    );

    res.json({ message: "Messages marked as read" });
  } catch (error) {
    console.error("Error marking as read:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;