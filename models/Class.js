// models/Class.js
const mongoose = require("mongoose");

const classSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    subject: { type: String },
    section: { type: String },
    room: { type: String },

    // Main teacher (creator)
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    teacherName: { type: String }, // snapshot
    teacherAvatar: { type: String }, // snapshot

    // 👇 New: additional co-teachers
    teachers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    classCode: { type: String, unique: true, required: true },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    archived: { type: Boolean, default: false },
    backgroundImage: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Class", classSchema);
