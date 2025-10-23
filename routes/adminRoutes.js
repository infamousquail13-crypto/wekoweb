// routes/adminRoutes.js
const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Class = require("../models/Class");
const DeletedItem = require("../models/DeletedItem");
const SupportTicket = require("../models/SupportTicket");
const ActivityLog = require("../models/ActivityLog");
const authMiddleware = require("../middleware/authMiddleware");

// Middleware to check admin role
const adminMiddleware = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." });
  }
  next();
};

// ==================== DASHBOARD STATS ====================
router.get("/dashboard/stats", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalTeachers = await User.countDocuments({ role: "teacher" });
    const totalStudents = await User.countDocuments({ role: "student" });
    const totalClasses = await Class.countDocuments();
    const activeClasses = await Class.countDocuments({ archived: false });
    const archivedClasses = await Class.countDocuments({ archived: true });
    const openTickets = await SupportTicket.countDocuments({ status: { $ne: "closed" } });
    const deletedItems = await DeletedItem.countDocuments();

    const recentActivity = await ActivityLog.find()
      .populate("user", "fullName email")
      .sort({ timestamp: -1 })
      .limit(10);

    res.json({
      stats: {
        totalUsers,
        totalTeachers,
        totalStudents,
        totalClasses,
        activeClasses,
        archivedClasses,
        openTickets,
        deletedItems
      },
      recentActivity
    });
  } catch (err) {
    console.error("Error fetching dashboard stats:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== USER MANAGEMENT ====================
// Get all users
router.get("/users", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    
    const query = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } }
      ];
    }

    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Create new user (Admin only)
router.post("/users/create", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { fullName, email, password, role } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
      role: role || "student",
      isActive: true
    });

    await newUser.save();

    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: "CREATE_USER",
      target: `User: ${fullName}`,
      details: { email, role }
    });

    res.status(201).json({ message: "User created successfully", user: newUser });
  } catch (err) {
    console.error("Error creating user:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Update user (Admin only)
router.put("/users/:userId", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { fullName, email, role, isActive } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { fullName, email, role, isActive },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: "UPDATE_USER",
      target: `User: ${user.fullName}`,
      details: { email, role, isActive }
    });

    res.json({ message: "User updated successfully", user });
  } catch (err) {
    console.error("Error updating user:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete user (move to recycle bin)
router.delete("/users/:userId", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Save to recycle bin
    await DeletedItem.create({
      itemType: "user",
      itemData: user.toObject(),
      deletedBy: req.user.id,
      originalId: userId
    });

    // Delete user
    await User.findByIdAndDelete(userId);

    await ActivityLog.create({
      user: req.user.id,
      action: "DELETE_USER",
      target: "user",
      targetId: userId,
      details: { email: user.email }
    });

    res.json({ message: "User deleted and moved to recycle bin" });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== CLASS MANAGEMENT ====================
// Get all classes
router.get("/classes", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { archived, search, page = 1, limit = 20 } = req.query;
    
    const query = {};
    if (archived !== undefined) query.archived = archived === "true";
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } }
      ];
    }

    const classes = await Class.find(query)
      .populate("teacher", "fullName email")
      .populate("teachers", "fullName email")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Class.countDocuments(query);

    res.json({
      classes,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (err) {
    console.error("Error fetching classes:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Delete class (move to recycle bin)
router.delete("/classes/:classId", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { classId } = req.params;

    const cls = await Class.findById(classId);
    if (!cls) {
      return res.status(404).json({ message: "Class not found" });
    }

    // Save to recycle bin
    await DeletedItem.create({
      itemType: "class",
      itemData: cls.toObject(),
      deletedBy: req.user.id,
      originalId: classId
    });

    await Class.findByIdAndDelete(classId);

    await ActivityLog.create({
      user: req.user.id,
      action: "DELETE_CLASS",
      target: "class",
      targetId: classId,
      details: { name: cls.name }
    });

    res.json({ message: "Class deleted and moved to recycle bin" });
  } catch (err) {
    console.error("Error deleting class:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== RECYCLE BIN ====================
// Get deleted items
router.get("/recycle-bin", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { type } = req.query;
    
    const query = {};
    if (type) query.itemType = type;

    const items = await DeletedItem.find(query)
      .populate("deletedBy", "fullName email")
      .sort({ deletedAt: -1 });

    res.json(items);
  } catch (err) {
    console.error("Error fetching recycle bin:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Restore item
router.post("/recycle-bin/:itemId/restore", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { itemId } = req.params;

    const deletedItem = await DeletedItem.findById(itemId);
    if (!deletedItem) {
      return res.status(404).json({ message: "Item not found" });
    }

    if (!deletedItem.canRestore) {
      return res.status(400).json({ message: "Item cannot be restored" });
    }

    // Restore based on type
    if (deletedItem.itemType === "user") {
      await User.create(deletedItem.itemData);
    } else if (deletedItem.itemType === "class") {
      await Class.create(deletedItem.itemData);
    }

    await DeletedItem.findByIdAndDelete(itemId);

    await ActivityLog.create({
      user: req.user.id,
      action: "RESTORE_ITEM",
      target: deletedItem.itemType,
      details: { originalId: deletedItem.originalId }
    });

    res.json({ message: `${deletedItem.itemType} restored successfully` });
  } catch (err) {
    console.error("Error restoring item:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Permanently delete
router.delete("/recycle-bin/:itemId", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { itemId } = req.params;
    await DeletedItem.findByIdAndDelete(itemId);
    res.json({ message: "Item permanently deleted" });
  } catch (err) {
    console.error("Error deleting item:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== SUPPORT TICKETS ====================
// Get all tickets
router.get("/tickets", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.query;
    
    const query = {};
    if (status) query.status = status;

    const tickets = await SupportTicket.find(query)
      .populate("user", "fullName email")
      .populate("responses.responder", "fullName")
      .sort({ createdAt: -1 });

    res.json(tickets);
  } catch (err) {
    console.error("Error fetching tickets:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Update ticket status
router.put("/tickets/:ticketId", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { status, priority } = req.body;

    const ticket = await SupportTicket.findByIdAndUpdate(
      ticketId,
      { status, priority },
      { new: true }
    ).populate("user", "fullName email");

    res.json(ticket);
  } catch (err) {
    console.error("Error updating ticket:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Add response to ticket
router.post("/tickets/:ticketId/response", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { message } = req.body;

    const ticket = await SupportTicket.findByIdAndUpdate(
      ticketId,
      {
        $push: {
          responses: {
            responder: req.user.id,
            message,
            createdAt: new Date()
          }
        },
        status: "in-progress"
      },
      { new: true }
    ).populate("user", "fullName email")
     .populate("responses.responder", "fullName");

    res.json(ticket);
  } catch (err) {
    console.error("Error adding response:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ==================== ACTIVITY LOGS ====================
router.get("/activity-logs", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;

    const logs = await ActivityLog.find()
      .populate("user", "fullName email")
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await ActivityLog.countDocuments();

    res.json({
      logs,
      totalPages: Math.ceil(total / limit),
      currentPage: page
    });
  } catch (err) {
    console.error("Error fetching activity logs:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;