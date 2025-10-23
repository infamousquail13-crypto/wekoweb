const express = require("express");
const router = express.Router();
const Attendance = require("../models/Attendance");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

// Record attendance for a class
router.post("/:classId/record", async (req, res) => {
  try {
    const { classId } = req.params;
    const { date, records } = req.body;

    console.log("📝 Recording attendance for class:", classId);
    console.log("📅 Date:", date);
    console.log("👥 Records count:", records.length);
    console.log("📦 Records:", JSON.stringify(records, null, 2));

    if (!date || !records || !Array.isArray(records)) {
      return res.status(400).json({ 
        message: "Missing required fields: date and records array" 
      });
    }

    // Delete existing records for this date
    await Attendance.deleteMany({ 
      classId, 
      date: new Date(date).toISOString().split("T")[0] 
    });

    console.log("🗑️ Deleted existing records for", date);

    // Create new records
    const attendanceRecords = records.map(record => ({
      classId,
      student: record.student,
      date: new Date(date),
      status: record.status || "absent"
    }));

    const saved = await Attendance.insertMany(attendanceRecords);
    
    console.log("✅ Saved", saved.length, "attendance records");

    res.status(201).json({ 
      message: "Attendance recorded successfully",
      count: saved.length 
    });

  } catch (error) {
    console.error("❌ Error recording attendance:", error);
    res.status(500).json({ 
      message: "Failed to record attendance", 
      error: error.message 
    });
  }
});

// Get attendance for a specific date
router.get("/:classId/date/:date", async (req, res) => {
  try {
    const { classId, date } = req.params;
    
    const records = await Attendance.find({
      classId,
      date: new Date(date)
    }).populate("student", "fullName email");

    res.json({ records });
  } catch (error) {
    console.error("Error fetching attendance:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get student's own attendance
router.get("/:classId/my-attendance", async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    
    const records = await Attendance.find({
      classId: req.params.classId,
      student: userId
    }).sort({ date: -1 });

    res.json({ records });
  } catch (error) {
    console.error("Error fetching my attendance:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get attendance for a date range
router.get("/:classId/range", async (req, res) => {
  try {
    const { start, end } = req.query;
    
    const records = await Attendance.find({
      classId: req.params.classId,
      date: { $gte: new Date(start), $lte: new Date(end) }
    }).populate("student", "fullName");

    res.json({ records });
  } catch (error) {
    console.error("Error fetching attendance range:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;