// routes/supportRoutes.js
const express = require("express");
const router = express.Router();
const SupportTicket = require("../models/SupportTicket");
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/support/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// Create support ticket
router.post("/", authMiddleware, upload.array("attachments", 5), async (req, res) => {
  try {
    const { subject, description, category, priority } = req.body;

    const attachments = req.files ? req.files.map(f => `/uploads/support/${f.filename}`) : [];

    const ticket = await SupportTicket.create({
      user: req.user.id,
      subject,
      description,
      category,
      priority: priority || "medium",
      attachments
    });

    await ticket.populate("user", "fullName email");

    res.json({ message: "Ticket created successfully", ticket });
  } catch (err) {
    console.error("Error creating ticket:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get user's tickets
router.get("/my-tickets", authMiddleware, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ user: req.user.id })
      .populate("responses.responder", "fullName")
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (err) {
    console.error("Error fetching tickets:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get single ticket
router.get("/:ticketId", authMiddleware, async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.ticketId)
      .populate("user", "fullName email")
      .populate("responses.responder", "fullName");

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    // Check if user owns ticket or is admin
    if (ticket.user._id.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }

    res.json(ticket);
  } catch (err) {
    console.error("Error fetching ticket:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;