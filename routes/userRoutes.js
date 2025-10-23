const express = require("express");
const router = express.Router();
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");
const bcryptjs = require("bcryptjs");
const fs = require("fs");

// ✅ Ensure uploads directory exists
const uploadDir = "uploads/users";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for profile images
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
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only images are allowed"));
  }
});

// ✅ Apply auth middleware to all routes
router.use(authMiddleware);

// ✅ Update profile route - MUST come before /me to avoid conflict
router.put("/update-profile", upload.single("profileImage"), async (req, res) => {
  try {
    console.log("📝 UPDATE PROFILE REQUEST");
    console.log("👤 User:", req.user);
    console.log("📦 Body:", req.body);
    console.log("📎 File:", req.file);

    const userId = req.user?.id || req.user?._id;
    const { fullName, currentPassword, newPassword } = req.body;

    if (!userId) {
      console.error("❌ No user ID found");
      return res.status(401).json({ message: "User not authenticated" });
    }

    const user = await User.findById(userId);
    if (!user) {
      console.error("❌ User not found:", userId);
      return res.status(404).json({ message: "User not found" });
    }

    console.log("✅ Found user:", user.fullName);

    // Update full name if provided
    if (fullName && fullName.trim()) {
      user.fullName = fullName.trim();
      console.log("✅ Updated name to:", fullName);
    }

    // Update profile image if provided
    if (req.file) {
      // Delete old profile image if exists
      if (user.profileImage) {
        const oldImagePath = path.join(__dirname, "..", user.profileImage);
        if (fs.existsSync(oldImagePath)) {
          try {
            fs.unlinkSync(oldImagePath);
            console.log("🗑️ Deleted old image");
          } catch (err) {
            console.warn("⚠️ Could not delete old image:", err.message);
          }
        }
      }
      
      user.profileImage = `/uploads/users/${req.file.filename}`;
      console.log("✅ Updated profile image to:", user.profileImage);
    }

    // Update password if both current and new are provided
    if (currentPassword && newPassword) {
      console.log("🔐 Attempting password change");
      
      const isMatch = await bcryptjs.compare(currentPassword, user.password);
      if (!isMatch) {
        console.error("❌ Current password incorrect");
        return res.status(400).json({ message: "Current password is incorrect" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters" });
      }

      const salt = await bcryptjs.genSalt(10);
      user.password = await bcryptjs.hash(newPassword, salt);
      console.log("✅ Updated password");
    }

    await user.save();
    console.log("✅ User saved successfully");

    // Return updated user without password
    const updatedUser = await User.findById(userId).select("-password");

    res.json({
      message: "Profile updated successfully",
      user: updatedUser
    });

  } catch (err) {
    console.error("❌ ERROR IN UPDATE PROFILE:", err);
    console.error("Stack:", err.stack);
    res.status(500).json({ 
      message: "Server error", 
      error: err.message 
    });
  }
});

// ✅ Get current user profile
router.get("/me", async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId).select("-password");
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (err) {
    console.error("Error fetching user:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ Change password route
router.put("/change-password", async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isMatch = await bcryptjs.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    // Hash new password
    const salt = await bcryptjs.genSalt(10);
    user.password = await bcryptjs.hash(newPassword, salt);
    await user.save();

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
