// models/Attendance.js
const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Class",
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ["present", "late", "absent"],
    default: "absent"
  }
}, { timestamps: true });

// Create index for efficient queries
attendanceSchema.index({ classId: 1, date: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);