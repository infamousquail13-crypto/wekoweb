const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  classworkId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Classwork',
    required: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  comment: {
    type: String,
    default: ''
  },
  attachments: [{
    originalName: String,
    filePath: String
  }],
  grade: {
    type: Number,
    min: 0
  },
  feedback: {
    type: String
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  gradedAt: {
    type: Date
  }
});

module.exports = mongoose.model('Submission', submissionSchema);
