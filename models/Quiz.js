const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['multiple-choice', 'true-false', 'identification', 'essay'],
    default: 'multiple-choice'
  },
  options: [{ type: String }],  // Only for multiple-choice
  correctAnswer: { type: mongoose.Schema.Types.Mixed },  // ✅ Can be Number, String, or Boolean
  points: { type: Number, default: 1 },
});

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  questions: [questionSchema],
  dueDate: { type: Date },
  duration: { type: Number, default: 30 },  // in minutes
  totalPoints: { type: Number },
  isExam: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Quiz", quizSchema);