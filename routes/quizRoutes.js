// routes/quizRoutes.js - COMPLETE FIXED VERSION with correct route order
const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Classwork = require('../models/classworkModel');
const Class = require('../models/Class');
const authMiddleware = require('../middleware/authMiddleware');
const QuizSubmission = require('../models/QuizSubmission');

router.use(authMiddleware);

// ====================================
// CREATE QUIZ/EXAM
// POST /api/quizzes
// ====================================
router.post('/', async (req, res) => {
  console.log('🔥🔥🔥 CREATE QUIZ ROUTE HIT!');
  console.log('📦 Body:', JSON.stringify(req.body, null, 2));
  console.log('👤 req.user:', req.user);

  try {
    const { classId, title, description, questions, duration, dueDate, totalPoints, type } = req.body;

    if (!classId || !title || !questions || !Array.isArray(questions)) {
      return res.status(400).json({
        success: false,
        message: 'Missing required: classId, title, questions'
      });
    }

    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    if (classDoc.teacher.toString() !== userId.toString()) {
      return res.status(403).json({ success: false, message: 'Only teacher can create quiz' });
    }

    const transformedQuestions = questions.map((q) => {
      const transformed = {
        questionText: q.question,
        type: q.type || 'multiple-choice',
        points: q.points || 1,
      };

      if (q.type === 'multiple-choice') {
        transformed.options = q.options.filter(opt => opt && opt.trim());
        if (typeof q.correctAnswer === 'string') {
          transformed.correctAnswer = transformed.options.indexOf(q.correctAnswer);
        } else {
          transformed.correctAnswer = q.correctAnswer;
        }
      } else if (q.type === 'true-false') {
        transformed.correctAnswer = q.correctAnswer;
        transformed.options = ['True', 'False'];
      } else if (q.type === 'identification') {
        transformed.correctAnswer = q.correctAnswer;
        transformed.options = [];
      } else if (q.type === 'essay') {
        transformed.correctAnswer = null;
        transformed.options = [];
      }

      return transformed;
    });

    const calculatedPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 1), 0);

    const quiz = new Quiz({
      classId: classId,
      teacher: userId,
      title,
      description: description || '',
      questions: transformedQuestions,
      duration: duration || 30,
      dueDate: dueDate ? new Date(dueDate) : null,
      totalPoints: totalPoints || calculatedPoints,
      isExam: type === 'exam'
    });

    await quiz.save();
    console.log('✅ Quiz saved with ID:', quiz._id);

    const classwork = new Classwork({
      classId: classId,
      classworkType: type === 'exam' ? 'exam' : 'quiz',
      title,
      instructions: description || '',
      points: totalPoints || calculatedPoints,
      dueDate: dueDate ? new Date(dueDate) : null,
      createdBy: userId
    });

    await classwork.save();
    console.log('✅ Classwork saved with ID:', classwork._id);

    res.status(201).json({
      success: true,
      message: `${type === 'exam' ? 'Exam' : 'Quiz'} created successfully!`,
      data: { quiz, classwork }
    });

  } catch (error) {
    console.error('❌ CREATE QUIZ ERROR:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create quiz',
      error: error.message
    });
  }
});

// ====================================
// ⚠️ IMPORTANT: More specific routes MUST come before generic routes
// ====================================

// GET /api/quizzes/class/:classId/all
router.get('/class/:classId/all', async (req, res) => {
  console.log('📚 GET /class/:classId/all - Fetching quizzes for:', req.params.classId);
  
  try {
    const quizzes = await Quiz.find({ classId: req.params.classId })
      .populate('teacher', 'fullName email')
      .sort({ createdAt: -1 });

    console.log('✅ Found', quizzes.length, 'quizzes');

    // Return plain array (matches frontend expectation)
    res.status(200).json(quizzes);
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json([]);
  }
});

// GET /api/quizzes/class/:classId
router.get('/class/:classId', async (req, res) => {
  console.log('📚 GET /class/:classId - Fetching quizzes for:', req.params.classId);
  
  try {
    const quizzes = await Quiz.find({ classId: req.params.classId })
      .populate('teacher', 'fullName email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: quizzes
    });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quizzes',
      error: error.message
    });
  }
});

// ====================================
// GET SINGLE QUIZ - Must be after /class routes!
// GET /api/quizzes/:quizId
// ====================================
router.get('/:quizId', async (req, res) => {
  console.log('🔍 GET /:quizId - Fetching quiz:', req.params.quizId);
  
  try {
    const quiz = await Quiz.findById(req.params.quizId)
      .populate('teacher', 'fullName email')
      .populate('classId', 'className classCode');

    if (!quiz) {
      console.log('❌ Quiz not found by ID, might be classwork ID');
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    console.log('✅ Quiz found:', quiz.title);

    res.status(200).json({
      success: true,
      data: quiz
    });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz',
      error: error.message
    });
  }
});

// ====================================
// DELETE QUIZ
// DELETE /api/quizzes/:quizId
// ====================================
router.delete('/:quizId', async (req, res) => {
  console.log('🗑️ DELETE /:quizId - Deleting quiz:', req.params.quizId);
  
  try {
    const userId = req.user?.id || req.user?._id;
    
    const quiz = await Quiz.findById(req.params.quizId);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    if (quiz.teacher.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    await Quiz.findByIdAndDelete(req.params.quizId);

    res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete quiz',
      error: error.message
    });
  }
});

// ====================================
// SUBMIT QUIZ (STUDENT)
// POST /api/quizzes/:quizId/submit
// ====================================
router.post('/:quizId/submit', async (req, res) => {
  console.log('📝 SUBMIT QUIZ:', req.params.quizId);
  
  try {
    const userId = req.user?.id || req.user?._id;
    const { answers } = req.body;

    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    // ✅ Check if past due date
    if (quiz.dueDate && new Date() > new Date(quiz.dueDate)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Submission deadline has passed. You cannot submit after the due date.' 
      });
    }

    // Check if already submitted
    const existing = await QuizSubmission.findOne({
      quiz: req.params.quizId,
      student: userId
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Already submitted' });
    }

    // Calculate score
    let score = 0;
    quiz.questions.forEach((q, idx) => {
      const studentAnswer = answers[idx];
      
      if (q.type === 'multiple-choice') {
        if (studentAnswer === q.correctAnswer) {
          score += q.points;
        }
      } else if (q.type === 'true-false') {
        if (String(studentAnswer) === String(q.correctAnswer)) {
          score += q.points;
        }
      } else if (q.type === 'identification') {
        if (String(studentAnswer).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) {
          score += q.points;
        }
      }
      // Essay questions don't auto-score
    });

    const submission = new QuizSubmission({
      quiz: req.params.quizId,
      student: userId,
      answers,
      score
    });

    await submission.save();

    res.status(201).json({
      success: true,
      message: 'Quiz submitted successfully',
      data: { score, totalPoints: quiz.totalPoints }
    });

  } catch (error) {
    console.error('❌ Submit error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit', error: error.message });
  }
});

// ====================================
// GET SUBMISSIONS (TEACHER)
// GET /api/quizzes/:quizId/submissions
// ====================================
router.get('/:quizId/submissions', async (req, res) => {
  console.log('📊 GET SUBMISSIONS for quiz:', req.params.quizId);
  
  try {
    const submissions = await QuizSubmission.find({ quiz: req.params.quizId })
      .populate('student', 'fullName email')
      .sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      data: submissions
    });

  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch submissions', error: error.message });
  }
});

module.exports = router;