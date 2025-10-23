// src/pages/UnifiedQuizExamDetail.jsx
// This REPLACES: QuizDetail.jsx, ExamDetail.jsx, and QuizExamDetail.jsx

import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { 
  ArrowLeft, Calendar, Clock, Award, FileQuestion,
  CheckCircle, XCircle, AlertCircle, Users, Play
} from "lucide-react";

export default function UnifiedQuizExamDetail() {
  const { classId, quizId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  
  const [quiz, setQuiz] = useState(null);
  const [classwork, setClasswork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState([]);
  const [showQuestions, setShowQuestions] = useState(false);
  
  // Student answer state
  const [studentAnswers, setStudentAnswers] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [myScore, setMyScore] = useState(null);
  const [taking, setTaking] = useState(false);

  const isExam = location.pathname.includes('/exam/');
  const type = isExam ? 'Exam' : 'Quiz';
  const isTeacher = user?.role === "teacher";

  useEffect(() => {
    fetchQuizDetail();
  }, [quizId]);

  const fetchQuizDetail = async () => {
    try {
      const token = localStorage.getItem("token");
      
      console.log('🔍 Fetching details for:', { classId, quizId, type });
      
      // 1. Try to get quiz from Quiz collection first (if quizId is from Quiz collection)
      let quizFromDB = null;
      try {
        const quizRes = await axios.get(
          `http://localhost:5000/api/quizzes/${quizId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (quizRes.data.success && quizRes.data.data) {
          quizFromDB = quizRes.data.data;
          console.log('✅ Found quiz by ID:', quizFromDB.title);
        }
      } catch (quizErr) {
        console.log('⚠️ Not found by quiz ID, trying classwork ID...');
      }
      
      // 2. Get all classwork to find the matching entry
      const classworkRes = await axios.get(
        `http://localhost:5000/api/classwork/class/${classId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      let foundClasswork = null;
      
      if (quizFromDB) {
        // If we found quiz, find classwork by title
        foundClasswork = classworkRes.data.find(cw => 
          cw.title === quizFromDB.title && 
          (cw.classworkType === 'quiz' || cw.classworkType === 'exam')
        );
      } else {
        // If quizId is actually classwork ID, find directly
        foundClasswork = classworkRes.data.find(cw => cw._id === quizId);
      }
      
      if (!foundClasswork) {
        console.error("❌ Classwork not found");
        setLoading(false);
        return;
      }
      
      setClasswork(foundClasswork);
      console.log('✅ Classwork found:', foundClasswork.title);
      
      // 2. Get quiz from Quiz collection
      const quizzesRes = await axios.get(
        `http://localhost:5000/api/quizzes/class/${classId}/all`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const matchingQuiz = quizzesRes.data.find(q => 
        q.title === foundClasswork.title && 
        q.isExam === (foundClasswork.classworkType === 'exam')
      );
      
      if (matchingQuiz) {
        setQuiz(matchingQuiz);
        setStudentAnswers(Array(matchingQuiz.questions?.length || 0).fill(null));
        console.log('✅ Quiz found with', matchingQuiz.questions?.length, 'questions');
        
        // 3. Fetch submissions
        try {
          const submissionsRes = await axios.get(
            `http://localhost:5000/api/quizzes/${matchingQuiz._id}/submissions`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          
          const subsData = submissionsRes.data?.data || submissionsRes.data?.submissions || [];
          setSubmissions(Array.isArray(subsData) ? subsData : []);
          
          // Check if current user has submitted
          if (!isTeacher) {
            const mySub = subsData.find(s => s.student?._id === user._id || s.student === user._id);
            if (mySub) {
              setSubmitted(true);
              setMyScore(mySub.score);
              setStudentAnswers(mySub.answers || []);
              console.log('✅ Found my submission, score:', mySub.score);
            }
          }
        } catch (subErr) {
          console.warn('⚠️ No submissions yet:', subErr.message);
        }
      } else {
        console.warn('⚠️ Quiz not found in Quiz collection');
      }
      
    } catch (err) {
      console.error("❌ Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTaking = () => {
    setTaking(true);
    setShowQuestions(true);
  };

  const handleAnswerChange = (questionIndex, value) => {
    if (submitted) return;
    const updated = [...studentAnswers];
    updated[questionIndex] = value;
    setStudentAnswers(updated);
  };

  const handleSubmitQuiz = async () => {
    if (!quiz || submitted) return;
    
    // ✅ Check if past due
    if (isPastDue) {
      alert("Submission deadline has passed. You cannot submit after the due date.");
      return;
    }
    
    // Check if all questions answered
    const unanswered = studentAnswers.filter(a => a === null || a === undefined).length;
    if (unanswered > 0) {
      if (!confirm(`You have ${unanswered} unanswered questions. Submit anyway?`)) {
        return;
      }
    }

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        `http://localhost:5000/api/quizzes/${quiz._id}/submit`,
        { answers: studentAnswers },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setSubmitted(true);
        setMyScore(res.data.data.score);
        setTaking(false);
        alert(`${type} submitted! Your score: ${res.data.data.score}/${quiz.totalPoints || quiz.questions.length}`);
        fetchQuizDetail(); // Refresh to get submission
      }
    } catch (err) {
      console.error('Submission error:', err);
      alert(err.response?.data?.message || 'Error submitting');
    }
  };

  if (loading) {
    return (
      <DashboardLayout role={user?.role}>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!classwork || !quiz) {
    return (
      <DashboardLayout role={user?.role}>
        <div className="max-w-4xl mx-auto p-6 text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">{type} Not Found</h2>
          <p className="text-gray-600 mb-6">This {type.toLowerCase()} may have been deleted.</p>
          <button
            onClick={() => navigate(`/class/${classId}`)}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Class
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const isPastDue = classwork.dueDate && new Date() > new Date(classwork.dueDate);

  return (
    <DashboardLayout role={user?.role}>
      <div className="max-w-6xl mx-auto p-6">
        <button
          onClick={() => navigate(`/class/${classId}`)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6"
        >
          <ArrowLeft size={20} />
          Back to Class
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <div className={`bg-white rounded-xl shadow-md border-l-4 p-6 ${
              isExam ? 'border-red-600' : 'border-green-600'
            }`}>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-4xl">{isExam ? '📋' : '❓'}</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  isExam ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                }`}>
                  {type}
                </span>
              </div>
              <h1 className="text-3xl font-bold mb-2">{classwork.title}</h1>
              {classwork.instructions && (
                <p className="text-gray-700 mt-4 p-4 bg-gray-50 rounded-lg">
                  {classwork.instructions}
                </p>
              )}

              {/* Stats */}
              <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <FileQuestion className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                  <p className="text-xs text-gray-600">Questions</p>
                  <p className="text-lg font-bold">{quiz.questions?.length || 0}</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg text-center">
                  <Clock className="w-5 h-5 text-purple-600 mx-auto mb-1" />
                  <p className="text-xs text-gray-600">Duration</p>
                  <p className="text-lg font-bold">{quiz.duration || 30} min</p>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg text-center">
                  <Award className="w-5 h-5 text-yellow-600 mx-auto mb-1" />
                  <p className="text-xs text-gray-600">Points</p>
                  <p className="text-lg font-bold">{quiz.totalPoints || 0}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg text-center">
                  <Users className="w-5 h-5 text-green-600 mx-auto mb-1" />
                  <p className="text-xs text-gray-600">Submitted</p>
                  <p className="text-lg font-bold">{submissions.length}</p>
                </div>
              </div>
            </div>

            {/* Teacher: Questions Preview */}
            {isTeacher && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <FileQuestion size={20} />
                    Questions ({quiz.questions?.length || 0})
                  </h2>
                  <button
                    onClick={() => setShowQuestions(!showQuestions)}
                    className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                  >
                    {showQuestions ? 'Hide' : 'Show'}
                  </button>
                </div>

                {showQuestions && quiz.questions?.map((q, idx) => (
                  <div key={idx} className="border rounded-lg p-4 mb-3 bg-gray-50">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold">Q{idx + 1}: {q.questionText}</h3>
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                        {q.points} pts
                      </span>
                    </div>

                    {q.type === 'multiple-choice' && q.options && (
                      <div className="mt-2 space-y-1">
                        {q.options.map((opt, i) => (
                          <div key={i} className={`p-2 rounded ${
                            q.correctAnswer === i ? 'bg-green-100 border border-green-300' : 'bg-white'
                          }`}>
                            {String.fromCharCode(65 + i)}. {opt}
                            {q.correctAnswer === i && <CheckCircle className="inline ml-2 w-4 h-4 text-green-600" />}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Student: Quiz Taking Interface */}
            {!isTeacher && !submitted && (
              <div className="bg-white rounded-xl shadow-md p-6">
                {!taking ? (
                  <div className="text-center py-8">
                    <FileQuestion className="w-16 h-16 text-blue-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">Ready to Start?</h3>
                    <p className="text-gray-600 mb-6">
                      {quiz.questions?.length} questions • {quiz.duration} minutes
                    </p>
                    {/* ✅ Show due date warning */}
                    {isPastDue && (
                      <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded text-left">
                        <p className="text-red-700 font-medium">
                          ⚠️ This {type.toLowerCase()} is past due. You cannot submit anymore.
                        </p>
                      </div>
                    )}
                    <button
                      onClick={handleStartTaking}
                      disabled={isPastDue}
                      className={`px-8 py-3 rounded-lg text-white font-semibold ${
                        isPastDue ? 'bg-gray-400 cursor-not-allowed' : 
                        isExam ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {isPastDue ? 'Past Due - Cannot Start' : `Start ${type}`}
                    </button>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-xl font-bold mb-4">Answer the Questions</h3>
                    {/* ✅ Show warning if taking past due (shouldn't happen but extra safety) */}
                    {isPastDue && (
                      <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded">
                        <p className="text-red-700 font-medium">
                          ⚠️ Warning: This {type.toLowerCase()} is past due. Submission will be rejected.
                        </p>
                      </div>
                    )}
                    {quiz.questions?.map((q, idx) => (
                      <div key={idx} className="border rounded-lg p-4 mb-4 bg-gray-50">
                        <p className="font-medium mb-3">
                          Q{idx + 1}: {q.questionText}
                        </p>

                        {q.type === 'multiple-choice' && (
                          <div className="space-y-2">
                            {q.options.map((opt, i) => (
                              <label key={i} className="flex items-center gap-3 p-2 hover:bg-white rounded cursor-pointer">
                                <input
                                  type="radio"
                                  name={`q-${idx}`}
                                  checked={studentAnswers[idx] === i}
                                  onChange={() => handleAnswerChange(idx, i)}
                                  className="w-4 h-4"
                                />
                                <span>{String.fromCharCode(65 + i)}. {opt}</span>
                              </label>
                            ))}
                          </div>
                        )}

                        {q.type === 'true-false' && (
                          <div className="flex gap-4">
                            {['true', 'false'].map((opt) => (
                              <label key={opt} className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`q-${idx}`}
                                  checked={studentAnswers[idx] === opt}
                                  onChange={() => handleAnswerChange(idx, opt)}
                                />
                                <span>{opt.charAt(0).toUpperCase() + opt.slice(1)}</span>
                              </label>
                            ))}
                          </div>
                        )}

                        {(q.type === 'identification' || q.type === 'essay') && (
                          <textarea
                            value={studentAnswers[idx] || ''}
                            onChange={(e) => handleAnswerChange(idx, e.target.value)}
                            className="w-full border rounded p-2"
                            rows={q.type === 'essay' ? 4 : 2}
                            placeholder="Type your answer..."
                          />
                        )}
                      </div>
                    ))}

                    <button
                      onClick={handleSubmitQuiz}
                      disabled={isPastDue}
                      className={`w-full py-3 rounded-lg text-white font-semibold ${
                        isPastDue ? 'bg-gray-400 cursor-not-allowed' :
                        isExam ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {isPastDue ? 'Cannot Submit (Past Due)' : `Submit ${type}`}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Student: Submitted View */}
            {!isTeacher && submitted && (
              <div className="bg-white rounded-xl shadow-md p-6 text-center">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">Submitted!</h3>
                <p className="text-2xl font-bold text-green-600 mb-2">
                  Score: {myScore} / {quiz.totalPoints || quiz.questions.length}
                </p>
                <p className="text-gray-600">
                  {Math.round((myScore / (quiz.totalPoints || quiz.questions.length)) * 100)}%
                </p>
              </div>
            )}

            {/* Teacher: Submissions */}
            {isTeacher && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Users size={20} />
                  Submissions ({submissions.length})
                </h2>

                {submissions.length > 0 ? (
                  <div className="space-y-3">
                    {submissions.map((sub) => (
                      <div key={sub._id} className="border rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-medium">{sub.student?.fullName || 'Student'}</p>
                            <p className="text-sm text-gray-600">
                              {new Date(sub.submittedAt).toLocaleString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-green-600">
                              {sub.score} / {quiz.totalPoints || quiz.questions.length}
                            </p>
                            <p className="text-sm text-gray-600">
                              {Math.round((sub.score / (quiz.totalPoints || quiz.questions.length)) * 100)}%
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">No submissions yet</p>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-md p-4">
              <h3 className="font-semibold mb-3">Details</h3>
              <div className="space-y-3">
                {classwork.dueDate && (
                  <div className="flex items-center gap-3">
                    <Calendar size={18} className="text-blue-600" />
                    <div>
                      <p className="text-xs text-gray-600">Due Date</p>
                      <p className="font-medium text-sm">
                        {new Date(classwork.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {!isTeacher && (
              <div className={`rounded-xl shadow-md p-4 ${
                submitted ? 'bg-green-50 border border-green-200' : 
                isPastDue ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'
              }`}>
                <h3 className="font-semibold mb-2">
                  {submitted ? '✅ Completed' : isPastDue ? '⚠️ Missing' : '📝 Not Started'}
                </h3>
                <p className="text-sm">
                  {submitted ? `Score: ${myScore}/${quiz.totalPoints || quiz.questions.length}` : 
                   isPastDue ? 'Past due' : 'Click Start to begin'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}