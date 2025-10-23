const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false, // ✅ not required at first
    },
    answer: { type: String, default: "" },
    file: {
      filePath: { type: String },
      originalName: { type: String },
    },
    grade: { type: String, default: "" },
    submittedAt: { type: Date, default: null },
  },
  { _id: true }
);

const classworkSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    classworkType: {
      type: String,
      enum: ["assignment", "quiz", "exam", "material"],
      default: "assignment",
      required: true,
    },
    title: { type: String, required: true },
    instructions: { type: String, default: "" },
    points: { type: Number, default: 0 },
    dueDate: { type: Date },
    attachments: [
      {
        filePath: { type: String },
        originalName: { type: String },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // ✅ allow creation even without author for now
    },
    submissions: {
      type: [submissionSchema],
      default: [], // ✅ ensures empty array works fine
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Classwork", classworkSchema);
