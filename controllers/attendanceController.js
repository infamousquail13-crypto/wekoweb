const Attendance = require("../models/Attendance");
const Class = require("../models/Class");

// 🧑‍🎓 Student marks attendance
exports.markAttendance = async (req, res) => {
  try {
    const { classId } = req.body;
    const studentId = req.user.id;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existing = await Attendance.findOne({
      classId,
      studentId,
      date: { $gte: today },
    });

    if (existing) {
      return res.status(400).json({ message: "Already marked for today" });
    }

    const attendance = await Attendance.create({ classId, studentId });
    res.status(201).json(attendance);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 👩‍🏫 Teacher gets all attendance for a class
exports.getClassAttendance = async (req, res) => {
  try {
    const { classId } = req.params;
    const records = await Attendance.find({ classId })
      .populate("studentId", "name email")
      .sort({ date: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 👩‍🏫 Teacher manually updates a student’s record
exports.updateAttendance = async (req, res) => {
  try {
    const { recordId } = req.params;
    const { status } = req.body;

    const updated = await Attendance.findByIdAndUpdate(
      recordId,
      { status },
      { new: true }
    );

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
