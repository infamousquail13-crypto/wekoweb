// quizController.js - FIXED to match your schemas
const Quiz = require('../models/Quiz');
const Classwork = require('../models/classworkModel');
const Class = require('../models/Class');
const QuizSubmission = require('../models/QuizSubmission');

// Create Quiz/Exam
exports.createQuiz = async (req, res) => {
  try {
    const {
      classId,
      title,
      description,
      questions,
      duration,
      dueDate,
      totalPoints,
      type // 'quiz' or 'exam'
    } = req.body;

    console.log('📝 Create quiz request:', { classId, title, type, questionsCount: questions?.length });

    // Validate required fields
    if (!classId || !title || !questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: classId, title, and questions array'
      });
    }

    // Verify class exists and user is the teacher
    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Check authorization - req.user.id from authMiddleware
    if (classDoc.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the class teacher can create quizzes'
      });
    }

    // Transform questions to match Quiz schema
    const transformedQuestions = questions.map((q, index) => ({
      questionText: q.question,
      options: q.options.filter(opt => opt.trim()), // Remove empty options
      correctAnswer: q.options.findIndex(opt => opt === q.correctAnswer), // Convert to index
      points: q.points || 1
    }));

    // Create the quiz with correct schema fields
    const quiz = new Quiz({
      classId: classId,           // ✅ matches Quiz schema
      teacher: req.user.id,        // ✅ matches Quiz schema
      title,
      description,
      questions: transformedQuestions,
      dueDate,
      totalPoints,
      isExam: type === 'exam'     // ✅ matches Quiz schema (boolean)
    });

    await quiz.save();
    console.log('✅ Quiz saved:', quiz._id);

    // Create corresponding Classwork entry with correct schema fields
    const classwork = new Classwork({
      classId: classId,                    // ✅ matches Classwork schema
      classworkType: type,                 // ✅ 'quiz' or 'exam'
      title,
      instructions: description || '',     // ✅ matches Classwork schema
      points: totalPoints || 0,
      dueDate,
      createdBy: req.user.id              // ✅ matches Classwork schema
    });

    await classwork.save();
    console.log('✅ Classwork saved:', classwork._id);

    res.status(201).json({
      success: true,
      message: `${type === 'exam' ? 'Exam' : 'Quiz'} created successfully!`,
      data: {
        quiz,
        classwork
      }
    });

  } catch (error) {
    console.error('❌ Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create quiz',
      error: error.message
    });
  }
};

// Get all quizzes for a class
exports.getClassQuizzes = async (req, res) => {
  try {
    const { classId } = req.params;

    const quizzes = await Quiz.find({ classId: classId })
      .populate('teacher', 'fullName email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: quizzes
    });

  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quizzes',
      error: error.message
    });
  }
};

// Get single quiz
exports.getQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId)
      .populate('teacher', 'fullName email')
      .populate('classId', 'className classCode');

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    res.status(200).json({
      success: true,
      data: quiz
    });

  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz',
      error: error.message
    });
  }
};

// Update quiz
exports.updateQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const updates = req.body;

    const quiz = await Quiz.findById(quizId);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check authorization
    if (quiz.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this quiz'
      });
    }

    const updatedQuiz = await Quiz.findByIdAndUpdate(
      quizId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Quiz updated successfully',
      data: updatedQuiz
    });

  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update quiz',
      error: error.message
    });
  }
};

// Delete quiz
exports.deleteQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await Quiz.findById(quizId);
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    // Check authorization
    if (quiz.teacher.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this quiz'
      });
    }

    await Quiz.findByIdAndDelete(quizId);

    res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully'
    });

  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete quiz',
      error: error.message
    });
  }
};

exports.getQuizSubmissions = async (req, res) => {
  try {
    const quizId = req.params.quizId;

    // Only teachers can fetch all submissions
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const submissions = await QuizSubmission.find({ quiz: quizId })
      .populate('student', 'fullName email')  // fetch student info
      .sort({ createdAt: -1 });

    res.json({ success: true, data: submissions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

