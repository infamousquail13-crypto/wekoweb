const express = require("express");
const router = express.Router();
const Class = require("../models/Class");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const DeletedItem = require("../models/DeletedItem");
const ActivityLog = require("../models/ActivityLog");

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const hash = crypto.createHash("md5").update(file.originalname + Date.now()).digest("hex");
    cb(null, hash + ext);
  },
});

const upload = multer({ storage });

// ====================
// PUT /api/classes/:id/background
// ====================
router.put("/:id/background", authMiddleware, upload.single("background"), async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    console.log("Class teacher id:", cls.teacher.toString());
    console.log("Logged-in user id:", req.user.id);
    console.log("req.user object:", req.user);

    // ✅ Allow main teacher or co-teacher to update background
    const isMainTeacher = cls.teacher.toString() === String(req.user.id);
    const isCoTeacher = cls.teachers.some(t => t.toString() === req.user.id);

    if (!isMainTeacher && !isCoTeacher) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const uploadedFilePath = `/uploads/${req.file.filename}`;

    // If the same image is already set, remove uploaded duplicate
    if (cls.backgroundImage === uploadedFilePath) {
      fs.unlinkSync(req.file.path); // remove duplicate file
      return res.json(cls); // no change
    }

    // Optionally remove previous background image from server
    if (cls.backgroundImage) {
      const prevPath = path.join(__dirname, "..", cls.backgroundImage);
      if (fs.existsSync(prevPath)) fs.unlinkSync(prevPath);
    }

    cls.backgroundImage = uploadedFilePath;
    await cls.save();

    res.json(cls);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// 🔹 Generate a random 6-character alphanumeric class code
const generateClassCode = () =>
  Math.random().toString(36).substring(2, 8).toUpperCase();

/* =====================================================
   TEACHER: Add a new class
===================================================== */
router.post("/add", authMiddleware, async (req, res) => {
  try {
    const { name, subject, section, room } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Class name is required" });
    }

    const newClass = new Class({
      name,
      subject,
      section,
      room,
      teacher: req.user.id, // from JWT
      teacherName: req.user.fullName, // snapshot
      teacherAvatar: req.user.profileImage || "", // snapshot
      classCode: generateClassCode(),
    });

    await newClass.save();
    res.status(201).json(newClass);
  } catch (err) {
    console.error("Error adding class:", err);
    res.status(500).json({ error: "Failed to add class" });
  }
});

/* =====================================================
   STUDENT: Join a class using class code
===================================================== */
router.post("/join", authMiddleware, async (req, res) => {
  try {
    const { classCode } = req.body;

    if (!classCode) {
      return res.status(400).json({ message: "Class code is required" });
    }

    // Find class
    const cls = await Class.findOne({ classCode: classCode.toUpperCase() });
    if (!cls) {
      return res.status(404).json({ message: "Invalid class code" });
    }

    // Prevent duplicate join
    if (cls.students.includes(req.user.id)) {
      return res.status(400).json({ message: "You already joined this class" });
    }

    // Add student to class
    cls.students.push(req.user.id);
    await cls.save();

    // Also update student's profile
    await User.findByIdAndUpdate(req.user.id, {
      $addToSet: { joinedClasses: cls._id },
    });

    res.json({ message: "Joined class successfully", class: cls });
  } catch (err) {
    console.error("Error joining class:", err);
    res.status(500).json({ error: "Failed to join class" });
  }
});

/* =====================================================
   TEACHER: Get all classes of logged-in teacher
   ✅ FIXED: Now includes classes where user is co-teacher
===================================================== */
router.get("/my-classes", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    
    const classes = await Class.find({ teacher: userId })
      .populate('teacher', 'fullName email profileImage') // ✅ Populate teacher info
      .populate('students', 'fullName email profileImage')
      .sort({ createdAt: -1 });
    
    res.json(classes);
  } catch (err) {
    console.error('Error fetching teacher classes:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* =====================================================
   TEACHER: Get archived classes
   ✅ FIXED: Now includes archived classes where user is co-teacher
===================================================== */
router.get("/archived", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    
    const classes = await Class.find({ 
      teacher: userId, 
      archived: true 
    })
      .populate('teacher', 'fullName email profileImage') // ✅ Populate teacher info
      .populate('students', 'fullName email profileImage')
      .sort({ createdAt: -1 });
    
    res.json(classes);
  } catch (err) {
    console.error('Error fetching archived classes:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* =====================================================
   TEACHER: Update class
   ✅ FIXED: Allow co-teachers to update
===================================================== */
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    // Check if user is main teacher or co-teacher
    const cls = await Class.findById(req.params.id);
    if (!cls) {
      return res.status(404).json({ error: "Class not found" });
    }

    const isMainTeacher = cls.teacher.toString() === req.user.id;
    const isCoTeacher = cls.teachers.some(t => t.toString() === req.user.id);

    if (!isMainTeacher && !isCoTeacher) {
      return res.status(403).json({ error: "Not authorized to update this class" });
    }

    // Update the class
    Object.assign(cls, req.body);
    await cls.save();

    res.json(cls);
  } catch (err) {
    console.error("Error updating class:", err);
    res.status(500).json({ error: "Failed to update class" });
  }
});

/* =====================================================
   TEACHER: Archive / Unarchive
   ✅ FIXED: Allow co-teachers
===================================================== */
router.put("/:id/archive", authMiddleware, async (req, res) => {
  try {
    const cls = await Class.findOne({
      _id: req.params.id,
      $or: [
        { teacher: req.user.id },
        { teachers: req.user.id }
      ]
    });
    
    if (!cls) return res.status(404).json({ message: "Class not found or not authorized" });
    
    cls.archived = true;
    cls.archivedAt = new Date();
    cls.archivedBy = req.user.id;
    await cls.save();

    // ✅ Log activity
    const ActivityLog = require("../models/ActivityLog");
    await ActivityLog.create({
      user: req.user.id,
      action: "ARCHIVE_CLASS",
      target: "class",
      targetId: cls._id,
      details: { className: cls.name }
    });
    
    res.json(cls);
  } catch (err) {
    console.error("Error archiving class:", err);
    res.status(500).json({ message: err.message });
  }
});

router.put("/:id/unarchive", authMiddleware, async (req, res) => {
  try {
    const cls = await Class.findOne({
      _id: req.params.id,
      $or: [
        { teacher: req.user.id },
        { teachers: req.user.id }
      ]
    });
    
    if (!cls) return res.status(404).json({ message: "Class not found or not authorized" });
    
    cls.archived = false;
    await cls.save();
    
    res.json(cls);
  } catch (err) {
    console.error("Error unarchiving class:", err);
    res.status(500).json({ message: err.message });
  }
});

/* =====================================================
   TEACHER: Delete class
   ✅ NOTE: Only main teacher can delete (recommended)
===================================================== */
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    // Only main teacher can delete
    const deletedClass = await Class.findOneAndDelete({
      _id: req.params.id,
      teacher: req.user.id, // Only main teacher
    });

    if (!deletedClass) {
      return res.status(404).json({ error: "Class not found or not authorized" });
    }

    res.json({ message: "Class deleted successfully" });
  } catch (err) {
    console.error("Error deleting class:", err);
    res.status(500).json({ error: "Failed to delete class" });
  }
});

/* =====================================================
   STUDENT: Get all classes the logged-in student joined
===================================================== */
router.get("/student-classes", authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    
    const classes = await Class.find({ students: userId })
      .populate('teacher', 'fullName email profileImage') // ✅ Populate teacher info
      .populate('students', 'fullName email profileImage')
      .sort({ createdAt: -1 });
    
    res.json(classes);
  } catch (err) {
    console.error('Error fetching student classes:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* =====================================================
   GET: Class by ID (teacher, co-teacher, or enrolled student)
   ✅ FIXED: Now includes co-teachers
===================================================== */
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const cls = await Class.findOne({
      _id: req.params.id,
      $or: [
        { teacher: req.user.id },      // Main teacher
        { teachers: req.user.id },     // OR co-teacher
        { students: req.user.id },     // OR student joined
      ],
    }).populate("students", "fullName email");

    if (!cls) {
      return res.status(403).json({ message: "Class not found or access denied" });
    }

    res.json(cls);
  } catch (err) {
    console.error("Error fetching class:", err);
    res.status(500).json({ error: "Failed to fetch class" });
  }
});

/* =====================================================
   GET: People in class (teacher + co-teachers + students)
   ✅ FIXED: Returns co-teachers array
===================================================== */
router.get("/:classId/people", authMiddleware, async (req, res) => {
  try {
    const cls = await Class.findById(req.params.classId)
      .populate("teacher", "fullName profileImage")
      .populate("teachers", "fullName profileImage") // co-teachers
      .populate("students", "fullName profileImage");

    if (!cls) return res.status(404).json({ message: "Class not found" });

    // Main teacher
    const teacher = cls.teacher
      ? {
          _id: cls.teacher._id,
          fullName: cls.teacher.fullName,
          profileImage: cls.teacher.profileImage || "/default-avatar.png",
        }
      : {
          _id: null,
          fullName: cls.teacherName || "Unknown Teacher",
          profileImage: cls.teacherAvatar || "/default-avatar.png",
        };

    // ✅ Map co-teachers
    const teachers = cls.teachers.map((t) => ({
      _id: t._id,
      fullName: t.fullName,
      profileImage: t.profileImage || "/default-avatar.png",
    }));

    // Students
    const students = cls.students.map((s) => ({
      _id: s._id,
      fullName: s.fullName,
      profileImage: s.profileImage || "/default-avatar.png",
    }));

    // ✅ Include teachers in response
    res.json({ teacher, teachers, students });
  } catch (err) {
    console.error("Error fetching people:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =====================================================
   STUDENT: Leave a class
===================================================== */
router.post("/:id/leave", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can leave classes" });
    }

    const cls = await Class.findById(req.params.id);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    cls.students = cls.students.filter(
      (studentId) => studentId.toString() !== req.user.id
    );
    await cls.save();

    await User.findByIdAndUpdate(req.user.id, {
      $pull: { joinedClasses: cls._id },
    });

    res.json({ message: "Left class successfully" });
  } catch (err) {
    console.error("Error leaving class:", err);
    res.status(500).json({ error: "Failed to leave class" });
  }
});

/* =====================================================
   TEACHER: Remove a member (student or co-teacher) from class
   ✅ Main teacher can remove anyone
   ✅ Co-teachers can remove students only
===================================================== */
router.post("/:id/remove-member", authMiddleware, async (req, res) => {
  try {
    const { userId, role } = req.body;
    const classId = req.params.id;

    if (!userId || !role) {
      return res.status(400).json({ message: "userId and role are required" });
    }

    const cls = await Class.findById(classId);
    if (!cls) return res.status(404).json({ message: "Class not found" });

    // Check permissions
    const isMainTeacher = cls.teacher.toString() === req.user.id;
    const isCoTeacher = cls.teachers.some(t => t.toString() === req.user.id);

    if (!isMainTeacher && !isCoTeacher) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Only main teacher can remove co-teachers
    if (role === "teacher" && !isMainTeacher) {
      return res.status(403).json({ message: "Only the main teacher can remove co-teachers" });
    }

    // Prevent removing the main teacher
    if (userId === cls.teacher.toString()) {
      return res.status(400).json({ message: "Cannot remove the main teacher" });
    }

    // Remove the member
    if (role === "teacher") {
      cls.teachers = cls.teachers.filter(t => t.toString() !== userId);
      await User.findByIdAndUpdate(userId, {
        $pull: { teachingClasses: cls._id },
      });
    } else if (role === "student") {
      cls.students = cls.students.filter(s => s.toString() !== userId);
      await User.findByIdAndUpdate(userId, {
        $pull: { joinedClasses: cls._id },
      });
    } else {
      return res.status(400).json({ message: "Invalid role" });
    }

    await cls.save();

    res.json({ 
      message: `${role === "teacher" ? "Co-teacher" : "Student"} removed successfully`,
      class: cls 
    });
  } catch (err) {
    console.error("Error removing member:", err);
    res.status(500).json({ error: "Failed to remove member" });
  }
});

// Update the delete route
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const cls = await Class.findOne({
      _id: req.params.id,
      teacher: req.user.id,
    });

    if (!cls) {
      return res.status(404).json({ error: "Class not found or not yours" });
    }

    // ✅ Save to recycle bin before deleting
    await DeletedItem.create({
      itemType: "class",
      itemData: cls.toObject(),
      deletedBy: req.user.id,
      originalId: cls._id.toString()
    });

    // ✅ Log activity
    await ActivityLog.create({
      user: req.user.id,
      action: "DELETE_CLASS",
      target: "class",
      targetId: cls._id,
      details: { className: cls.name }
    });

    // Now delete
    await Class.findByIdAndDelete(req.params.id);

    res.json({ message: "Class deleted and moved to recycle bin" });
  } catch (err) {
    console.error("Error deleting class:", err);
    res.status(500).json({ error: "Failed to delete class" });
  }
});

// GET student's archived classes
router.get("/student-archived", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const classes = await Class.find({
      students: userId,
      archived: true // ✅ Only get archived classes
    })
      .populate("teacher", "fullName email")
      .sort({ updatedAt: -1 });

    res.json(classes);
  } catch (err) {
    console.error("Error fetching student archived classes:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET public class preview (for landing page)
router.get('/public-preview', async (req, res) => {
  try {
    const classes = await Class.find({ archived: false })
      .populate('teacher', 'fullName email profileImage') // ✅ Populate teacher info
      .select('name subject section room backgroundImage teacher classCode')
      .limit(12)
      .sort({ createdAt: -1 });

    res.json(classes);
  } catch (err) {
    console.error('Error fetching public preview:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;