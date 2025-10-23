const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Classwork = require("../models/classworkModel");
const authMiddleware = require("../middleware/authMiddleware");
const Class = require("../models/Class");

// ---------------------------
// Ensure uploads directory exists
// ---------------------------
const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

// ---------------------------
// Multer storage config
// ---------------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) =>
    cb(
      null,
      Date.now() + "-" + Math.round(Math.random() * 1e9) + path.extname(file.originalname)
    ),
});
const upload = multer({ storage });

// ---------------------------
// Populate rules
// ---------------------------
const populateSubmissions = { path: "submissions.student", select: "fullName email profileImage role" };
const populateCreatedBy = { path: "createdBy", select: "fullName email profileImage role" };

async function getPopulatedClasswork(id) {
  return await Classwork.findById(id)
    .populate(populateSubmissions)
    .populate(populateCreatedBy);
}

// ---------------------------
// Add classwork (teacher)
// ---------------------------
router.post("/add", authMiddleware, upload.array("attachments", 5), async (req, res) => {
  try {
    const { classId, classworkType, title, instructions, points, dueDate } = req.body;
    console.log("📩 Incoming classwork data:", req.body);
    if (!classId || !classworkType || !title)
      return res.status(400).json({ message: "Classwork details are incomplete" });


    const attachments = req.files?.map(file => ({ filePath: `/uploads/${file.filename}`, originalName: file.originalname })) || [];

    const newCw = new Classwork({
      classId,
      classworkType,
      title,
      instructions,
      points: Number(points) || 0,
      dueDate: dueDate ? new Date(dueDate) : null,
      attachments,
      createdBy: req.user.id, // ✅ fixed
    });

    await newCw.save();
    res.status(201).json(newCw);
  } catch (err) {
    console.error("❌ Add classwork error:", err);
    res.status(500).json({ message: "Failed to add classwork", error: err.message });
  }
  console.log("📩 Incoming classwork data:", req.body);


});

// ---------------------------
// Fetch all classwork for a class
// ---------------------------
router.get("/class/:classId", authMiddleware, async (req, res) => {
  try {
    const classworkList = await Classwork.find({ classId: req.params.classId })
      .sort({ createdAt: -1 })
      .populate(populateCreatedBy);
    res.status(200).json(classworkList);
  } catch (err) {
    console.error("❌ Fetch classwork error:", err);
    res.status(500).json({ error: "Failed to fetch classwork" });
  }
});

// ---------------------------
// Fetch single classwork detail
// ---------------------------
router.get("/detail/:id", authMiddleware, async (req, res) => {
  try {
    const classwork = await getPopulatedClasswork(req.params.id);
    if (!classwork) return res.status(404).json({ message: "Classwork not found" });

    const classData = await Class.findById(classwork.classId).populate("students", "fullName email profileImage");
    if (!classData) return res.status(404).json({ message: "Class not found" });

    const mergedSubmissions = classData.students.map(student => {
      const existing = classwork.submissions.find(sub => sub.student && String(sub.student._id) === String(student._id));
      return existing || { student, answer: null, file: null, submittedAt: null, grade: null, status: "not_submitted" };
    });

    const extraSubs = classwork.submissions.filter(sub => sub.student && !classData.students.some(s => String(s._id) === String(sub.student._id)));

    res.json({ ...classwork.toObject(), submissions: [...mergedSubmissions, ...extraSubs] });
  } catch (err) {
    console.error("❌ Fetch classwork detail error:", err);
    res.status(500).json({ error: "Failed to fetch classwork detail" });
  }
});

// ---------------------------
// Submit classwork (student)
// ---------------------------
router.post("/submit/:id", authMiddleware, upload.single("file"), async (req, res) => {
  try {
    const { answer } = req.body;
    const userId = req.user.id; // ✅ fixed
    const cw = await Classwork.findById(req.params.id);
    if (!cw) return res.status(404).json({ message: "Classwork not found" });
    if (cw.dueDate && new Date() > new Date(cw.dueDate))
      return res.status(403).json({ message: "Submission closed. Due date passed." });

    cw.submissions = cw.submissions.filter(sub => String(sub.student?._id || sub.student) !== String(userId));

    cw.submissions.push({
      student: userId,
      answer: answer || "",
      file: req.file ? { filePath: `/uploads/${req.file.filename}`, originalName: req.file.originalname } : null,
      submittedAt: new Date(),
    });

    await cw.save();
    const populated = await getPopulatedClasswork(cw._id);
    res.status(200).json({ message: "Submitted successfully", classwork: populated });
  } catch (err) {
    console.error("❌ Submit error:", err);
    res.status(500).json({ message: "Error submitting classwork", error: err.message });
  }
});

// ---------------------------
// Unsubmit classwork (student)
// ---------------------------
router.delete("/unsubmit/:id", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id; // ✅ fixed
    const cw = await Classwork.findById(req.params.id);
    if (!cw) return res.status(404).json({ message: "Classwork not found" });
    if (cw.dueDate && new Date() > new Date(cw.dueDate))
      return res.status(403).json({ message: "Cannot unsubmit after due date" });

    cw.submissions = cw.submissions.filter(sub => String(sub.student?._id || sub.student) !== String(userId));
    await cw.save();

    const populated = await getPopulatedClasswork(cw._id);
    res.json({ message: "Submission removed successfully", classwork: populated });
  } catch (err) {
    console.error("❌ Unsubmit error:", err);
    res.status(500).json({ error: "Failed to unsubmit" });
  }
});

// ---------------------------
// Update classwork (teacher only)
// ---------------------------
router.put("/:id", authMiddleware, upload.array("attachments", 5), async (req, res) => {
  try {
    const { title, instructions, points, dueDate, classworkType, removeAttachments } = req.body;
    const cw = await Classwork.findById(req.params.id);
    if (!cw) return res.status(404).json({ message: "Classwork not found" });
    if (!cw.createdBy || String(cw.createdBy) !== String(req.user.id)) // ✅ fixed
      return res.status(403).json({ message: "Not authorized" });

    cw.title = title ?? cw.title;
    cw.instructions = instructions ?? cw.instructions;
    cw.points = points ?? cw.points;
    cw.dueDate = dueDate ? new Date(dueDate) : cw.dueDate;
    cw.classworkType = classworkType ?? cw.classworkType;

    if (removeAttachments) {
      const toRemove = Array.isArray(removeAttachments) ? removeAttachments : [removeAttachments];
      cw.attachments = cw.attachments.filter(att => !toRemove.includes(att.filePath) && !toRemove.includes(att.originalName));
    }

    if (req.files?.length) {
      const newFiles = req.files.map(file => ({ filePath: `/uploads/${file.filename}`, originalName: file.originalname }));
      cw.attachments = [...cw.attachments, ...newFiles];
    }

    await cw.save();
    const populated = await getPopulatedClasswork(cw._id);
    res.json(populated);
  } catch (err) {
    console.error("❌ Update classwork error:", err);
    res.status(500).json({ error: "Failed to update classwork" });
  }
});

// ---------------------------
// Delete classwork (teacher only)
// ---------------------------
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const cw = await Classwork.findById(req.params.id);
    if (!cw) return res.status(404).json({ message: "Classwork not found" });

    const cls = await Class.findById(cw.classId);
    if (String(cw.createdBy) !== String(req.user.id) && String(cls.teacher) !== String(req.user.id)) // ✅ fixed
      return res.status(403).json({ message: "Not authorized" });

    await cw.deleteOne();
    res.json({ message: "Classwork deleted successfully" });
  } catch (err) {
    console.error("❌ Delete classwork error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------------------
// Update grade (teacher only)
// ---------------------------
router.put("/grade/:submissionId", authMiddleware, async (req, res) => {
  try {
    const { grade } = req.body;
    const { submissionId } = req.params;
    if (grade === undefined || grade === null) return res.status(400).json({ message: "Grade is required" });

    const cw = await Classwork.findOne({ "submissions._id": submissionId });
    if (!cw) return res.status(404).json({ message: "Submission not found" });
    if (String(cw.createdBy) !== String(req.user.id)) // ✅ fixed
      return res.status(403).json({ message: "Not authorized to grade this submission" });

    const submission = cw.submissions.id(submissionId);
    submission.grade = grade;
    await cw.save();

    const populated = await getPopulatedClasswork(cw._id);
    res.json({ message: "Grade updated successfully", classwork: populated });
  } catch (err) {
    console.error("❌ Update grade error:", err);
    res.status(500).json({ error: "Failed to update grade" });
  }
});

// GET single classwork by ID
router.get('/:classworkId', authMiddleware, async (req, res) => {
  try {
    const classwork = await Classwork.findById(req.params.classworkId)
      .populate('createdBy', 'fullName email');
    
    if (!classwork) {
      return res.status(404).json({ message: 'Classwork not found' });
    }

    res.json(classwork);
  } catch (error) {
    console.error('Error fetching classwork:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET my submission for a classwork
router.get('/:classworkId/my-submission', authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const Submission = require('../models/Submission');
    
    const submission = await Submission.findOne({
      classworkId: req.params.classworkId,
      studentId: userId
    });

    if (!submission) {
      return res.status(404).json({ message: 'No submission found' });
    }

    res.json(submission);
  } catch (error) {
    console.error('Error fetching submission:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET all submissions for a classwork (teacher only)
router.get('/:classworkId/submissions', authMiddleware, async (req, res) => {
  try {
    const Submission = require('../models/Submission');
    
    const submissions = await Submission.find({
      classworkId: req.params.classworkId
    })
    .populate('studentId', 'fullName email profileImage') // ✅ Changed from 'student' to 'studentId'
    .sort({ submittedAt: -1 });

    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// SUBMIT classwork
router.post('/:classworkId/submit', authMiddleware, upload.array('attachments', 10), async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { comment } = req.body;
    const files = req.files || [];

    console.log('📝 Submitting classwork:', req.params.classworkId);
    console.log('👤 User:', userId);
    console.log('💬 Comment:', comment);
    console.log('📎 Files:', files.length);

    const Submission = require('../models/Submission');
    const Classwork = require('../models/classworkModel');

    // ✅ Get classwork to check due date
    const classwork = await Classwork.findById(req.params.classworkId);
    
    if (!classwork) {
      return res.status(404).json({ message: 'Classwork not found' });
    }

    // ✅ Check if past due date
    if (classwork.dueDate && new Date() > new Date(classwork.dueDate)) {
      return res.status(400).json({ 
        message: 'Submission deadline has passed. You cannot submit after the due date.' 
      });
    }

    // Check if already submitted
    const existing = await Submission.findOne({
      classworkId: req.params.classworkId,
      studentId: userId
    });

    if (existing) {
      return res.status(400).json({ message: 'Already submitted' });
    }

    // Handle file uploads
    const attachments = files.map(file => ({
      originalName: file.originalname,
      filePath: `/uploads/${file.filename}`
    }));

    const submission = new Submission({
      classworkId: req.params.classworkId,
      studentId: userId,
      comment: comment || '',
      attachments,
      submittedAt: new Date()
    });

    await submission.save();
    console.log('✅ Submission saved');

    res.status(201).json({
      message: 'Submitted successfully',
      submission
    });
  } catch (error) {
    console.error('❌ Submission error:', error);
    res.status(500).json({ message: 'Failed to submit', error: error.message });
  }
});

// UPDATE classwork
router.put('/:classworkId', authMiddleware, upload.array('attachments', 10), async (req, res) => {
  try {
    const { title, instructions, points, dueDate, existingAttachments } = req.body;
    const newFiles = req.files || [];

    const classwork = await Classwork.findById(req.params.classworkId);
    
    if (!classwork) {
      return res.status(404).json({ message: 'Classwork not found' });
    }

    // Update fields
    if (title) classwork.title = title;
    if (instructions !== undefined) classwork.instructions = instructions;
    if (points !== undefined) classwork.points = points;
    if (dueDate) classwork.dueDate = dueDate;

    // Handle attachments
    let updatedAttachments = [];
    
    // Keep existing attachments that weren't removed
    if (existingAttachments) {
      try {
        const keepFiles = JSON.parse(existingAttachments);
        updatedAttachments = keepFiles.map(filePath => ({
          originalName: filePath.split('/').pop(),
          filePath
        }));
      } catch (e) {
        console.error('Error parsing existing attachments:', e);
      }
    }

    // Add new attachments
    const newAttachments = newFiles.map(file => ({
      originalName: file.originalname,
      filePath: `/uploads/${file.filename}`
    }));

    classwork.attachments = [...updatedAttachments, ...newAttachments];

    await classwork.save();

    res.json({ 
      message: 'Classwork updated successfully',
      classwork 
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ message: 'Failed to update classwork', error: error.message });
  }
});

// UNSUBMIT classwork
router.delete('/:classworkId/unsubmit', authMiddleware, async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const Submission = require('../models/Submission');
    const Classwork = require('../models/classworkModel');

    console.log('🔙 Unsubmitting classwork:', req.params.classworkId);
    console.log('👤 User:', userId);

    // ✅ Get classwork to check due date
    const classwork = await Classwork.findById(req.params.classworkId);
    
    if (!classwork) {
      return res.status(404).json({ message: 'Classwork not found' });
    }

    // ✅ Check if past due date (cannot unsubmit after due date)
    if (classwork.dueDate && new Date() > new Date(classwork.dueDate)) {
      return res.status(400).json({ 
        message: 'Cannot unsubmit after the due date has passed.' 
      });
    }

    const result = await Submission.findOneAndDelete({
      classworkId: req.params.classworkId,
      studentId: userId
    });

    if (!result) {
      return res.status(404).json({ message: 'No submission found' });
    }

    console.log('✅ Unsubmitted successfully');
    res.json({ message: 'Unsubmitted successfully' });
  } catch (error) {
    console.error('❌ Unsubmit error:', error);
    res.status(500).json({ message: 'Failed to unsubmit', error: error.message });
  }
});

// GRADE a submission (teacher only)
router.put('/:classworkId/submissions/:submissionId/grade', authMiddleware, async (req, res) => {
  try {
    const { grade, feedback } = req.body;
    const Submission = require('../models/Submission');

    console.log('📝 Grading submission:', req.params.submissionId);
    console.log('Grade:', grade, 'Feedback:', feedback);

    const submission = await Submission.findById(req.params.submissionId);
    
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    submission.grade = grade;
    submission.feedback = feedback || '';
    submission.gradedAt = new Date();

    await submission.save();

    console.log('✅ Graded successfully');

    res.json({ 
      message: 'Graded successfully',
      submission 
    });
  } catch (error) {
    console.error('❌ Grading error:', error);
    res.status(500).json({ message: 'Failed to grade', error: error.message });
  }
});

module.exports = router;
