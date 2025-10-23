import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { 
  ArrowLeft, Save, Plus, Trash2, Clock, Calendar, 
  Award, CheckCircle, XCircle, FileText, HelpCircle 
} from "lucide-react";

export default function QuizExamForm() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const formType = "exam";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [totalPoints, setTotalPoints] = useState(100);
  const [duration, setDuration] = useState(30);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ show: false, message: "", type: "" });

  const questionsEndRef = useRef(null);

  useEffect(() => {
    questionsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [questions]);

  const showNotification = (message, type = "success") => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "" });
    }, 5000);
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: Date.now(),
        question: "",
        type: "multiple-choice",
        points: 1,
        options: ["", "", "", ""],
        correctAnswer: "",
      },
    ]);
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(
      questions.map((q) => (q.id === id ? { ...q, [field]: value } : q))
    );
  };

  const addChoice = (qid) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid ? { ...q, options: [...q.options, ""] } : q
      )
    );
  };

  const removeChoice = (qid, index) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid
          ? { ...q, options: q.options.filter((_, i) => i !== index) }
          : q
      )
    );
  };

  const handleChoiceChange = (qid, index, value) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid
          ? {
              ...q,
              options: q.options.map((c, i) => (i === index ? value : c)),
            }
          : q
      )
    );
  };

  const setCorrectAnswer = (qid, index) => {
    setQuestions(
      questions.map((q) =>
        q.id === qid ? { ...q, correctAnswer: q.options[index] } : q
      )
    );
  };

  const removeQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      showNotification("Please enter a title", "error");
      return;
    }

    if (questions.length === 0) {
      showNotification("Please add at least one question", "error");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question.trim()) {
        showNotification(`Question ${i + 1} is empty`, "error");
        return;
      }

      if (q.type === "multiple-choice") {
        const filledOptions = q.options.filter(opt => opt.trim());
        if (filledOptions.length < 2) {
          showNotification(`Question ${i + 1} needs at least 2 options`, "error");
          return;
        }
        if (!q.correctAnswer) {
          showNotification(`Question ${i + 1} needs a correct answer`, "error");
          return;
        }
      }

      if (q.type === "true-false" && !q.correctAnswer) {
        showNotification(`Question ${i + 1} needs a correct answer`, "error");
        return;
      }

      if (q.type === "identification" && !q.correctAnswer) {
        showNotification(`Question ${i + 1} needs a correct answer`, "error");
        return;
      }
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const calculatedPoints = questions.reduce((sum, q) => sum + Number(q.points), 0);

      const payload = {
        classId,
        title,
        description,
        type: formType,
        duration,
        dueDate,
        totalPoints: totalPoints || calculatedPoints,
        questions: questions.map(q => ({
          question: q.question,
          type: q.type,
          options: q.type === "multiple-choice" ? q.options.filter(opt => opt.trim()) : [],
          correctAnswer: q.correctAnswer || "",
          points: Number(q.points)
        }))
      };

      const response = await axios.post(
        "http://localhost:5000/api/quizzes",
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.success) {
        showNotification(
          response.data.message || "Exam created successfully!",
          "success"
        );

        setTimeout(() => {
          navigate(`/class/${classId}`);
        }, 2000);
      }
    } catch (error) {
      console.error("❌ Error creating quiz/exam:", error);
      showNotification(
        error.response?.data?.message || "Failed to create. Please try again.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const questionTypeIcons = {
    "multiple-choice": "🔘",
    "true-false": "✓✗",
    "identification": "✏️",
    "essay": "📝"
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Notification Toast */}
      {notification.show && (
        <div className={`fixed top-6 right-6 z-50 animate-slide-in-right ${
          notification.type === "success" ? "bg-green-500" :
          notification.type === "error" ? "bg-red-500" : "bg-blue-500"
        } text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px]`}>
          {notification.type === "success" ? <CheckCircle size={24} /> :
           notification.type === "error" ? <XCircle size={24} /> : <HelpCircle size={24} />}
          <div className="flex-1">
            <p className="font-medium">{notification.message}</p>
          </div>
          <button
            onClick={() => setNotification({ show: false, message: "", type: "" })}
            className="text-white hover:text-gray-200 transition"
          >
            <XCircle size={20} />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="sticky top-0 z-40 bg-white border-b shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(`/class/${classId}`)}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition"
              >
                <ArrowLeft size={20} />
                Back to Class
              </button>
              <div className="border-l pl-4">
                <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                  <FileText className="text-purple-600" size={28} />
                  Create Exam
                </h1>
                <p className="text-sm text-gray-500">Design your assessment</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">
                {questions.length} {questions.length === 1 ? 'question' : 'questions'}
              </span>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-lg hover:from-green-700 hover:to-green-600 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition font-medium"
              >
                <Save size={18} />
                {loading ? "Saving..." : "Save Exam"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8 pb-24">
        {/* Exam Settings Card */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 mb-6">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-gray-800">
            <span className="text-2xl">⚙️</span>
            Exam Settings
          </h2>

          <div className="space-y-5">
            {/* Title */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Exam Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g., Midterm Examination"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Description / Instructions
              </label>
              <textarea
                placeholder="Provide instructions or description for students..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                rows="3"
              />
            </div>

            {/* Grid Settings */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <Clock size={16} className="text-blue-600" />
                  Duration (minutes) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <Calendar size={16} className="text-green-600" />
                  Due Date & Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <Award size={16} className="text-amber-600" />
                  Total Points
                </label>
                <input
                  type="number"
                  value={totalPoints}
                  onChange={(e) => setTotalPoints(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
                  min="1"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Questions Section */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold flex items-center gap-2 text-gray-800">
              <span className="text-2xl">📋</span>
              Questions
            </h2>
            <button
              type="button"
              onClick={addQuestion}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg hover:from-blue-700 hover:to-blue-600 shadow-md hover:shadow-lg transition font-medium"
            >
              <Plus size={18} />
              Add Question
            </button>
          </div>

          {questions.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-lg border-2 border-dashed border-gray-300 p-12 text-center">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-xl font-bold text-gray-700 mb-2">No Questions Yet</h3>
              <p className="text-gray-500 mb-6">Click "Add Question" to start creating your exam</p>
              <button
                type="button"
                onClick={addQuestion}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-md transition font-medium"
              >
                <Plus size={20} />
                Add Your First Question
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, qIndex) => (
                <div
                  key={q.id}
                  className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 relative hover:shadow-xl transition"
                >
                  {/* Question Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-full font-bold shadow-md">
                        {qIndex + 1}
                      </span>
                      <span className="text-2xl">{questionTypeIcons[q.type]}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeQuestion(q.id)}
                      className="flex items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition font-medium"
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  </div>

                  {/* Question Input */}
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Question <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      placeholder="Enter your question here..."
                      value={q.question}
                      onChange={(e) => updateQuestion(q.id, "question", e.target.value)}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                      rows="2"
                      required
                    />
                  </div>

                  {/* Type & Points Grid */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Question Type
                      </label>
                      <select
                        value={q.type}
                        onChange={(e) => updateQuestion(q.id, "type", e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition bg-white"
                      >
                        <option value="multiple-choice">🔘 Multiple Choice</option>
                        <option value="true-false">✓✗ True or False</option>
                        <option value="identification">✏️ Identification</option>
                        <option value="essay">📝 Essay</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                        <Award size={16} className="text-amber-500" />
                        Points
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={q.points}
                        onChange={(e) => updateQuestion(q.id, "points", e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
                      />
                    </div>
                  </div>

                  {/* MULTIPLE CHOICE OPTIONS */}
                  {q.type === "multiple-choice" && (
                    <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                      <label className="block text-sm font-semibold text-gray-700 mb-3">
                        Answer Options
                      </label>
                      <div className="space-y-2">
                        {q.options.map((choice, index) => (
                          <div
                            key={index}
                            className={`flex items-center gap-3 p-3 rounded-lg transition ${
                              q.correctAnswer === choice
                                ? "bg-green-100 border-2 border-green-400 shadow-sm"
                                : "bg-white border-2 border-gray-200"
                            }`}
                          >
                            <span className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg font-bold shadow-sm">
                              {String.fromCharCode(65 + index)}
                            </span>
                            <input
                              type="text"
                              value={choice}
                              onChange={(e) => handleChoiceChange(q.id, index, e.target.value)}
                              className="flex-1 px-3 py-2 border-0 bg-transparent focus:outline-none"
                              placeholder={`Option ${String.fromCharCode(65 + index)}`}
                            />
                            <button
                              type="button"
                              onClick={() => setCorrectAnswer(q.id, index)}
                              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                                q.correctAnswer === choice
                                  ? "bg-green-600 text-white shadow-md"
                                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                              }`}
                            >
                              {q.correctAnswer === choice ? "✓ Correct" : "Set"}
                            </button>
                            {q.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeChoice(q.id, index)}
                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => addChoice(q.id)}
                        className="mt-3 flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-100 rounded-lg transition font-medium"
                      >
                        <Plus size={16} />
                        Add Choice
                      </button>
                    </div>
                  )}

                  {/* TRUE/FALSE */}
                  {q.type === "true-false" && (
                    <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                      <label className="block text-sm font-semibold text-gray-700 mb-3">
                        Correct Answer <span className="text-red-500">*</span>
                      </label>
                      <div className="flex gap-3">
                        {{
                          true: "✓ True",
                          false: "✗ False"
                        }[q.correctAnswer]}
                      </div>
                    </div>
                  )}

                  {/* IDENTIFICATION */}
                  {q.type === "identification" && (
                    <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-100">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Correct Answer <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={q.correctAnswer || ""}
                        onChange={(e) => updateQuestion(q.id, "correctAnswer", e.target.value)}
                        className="w-full px-4 py-3 border-2 border-yellow-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent transition"
                        placeholder="Enter the correct answer"
                        required
                      />
                    </div>
                  )}

                  {/* ESSAY */}
                  {q.type === "essay" && (
                    <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                      <div className="flex items-start gap-3">
                        <HelpCircle size={20} className="text-indigo-600 mt-1" />
                        <div>
                          <p className="font-medium text-indigo-900">Essay Question</p>
                          <p className="text-sm text-indigo-700 mt-1">
                            This question will be graded manually by the teacher. Students can write their answer in a text box.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div ref={questionsEndRef}></div>
        </div>
      </div>

      {/* Floating Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-2xl z-40">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={addQuestion}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-md transition font-medium"
              >
                <Plus size={18} />
                Add Question
              </button>
              <span className="text-sm text-gray-600">
                Total: <span className="font-bold">{questions.length}</span> questions, 
                <span className="font-bold ml-1">{questions.reduce((sum, q) => sum + Number(q.points), 0)}</span> points
              </span>
            </div>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-lg hover:from-green-700 hover:to-green-600 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition font-semibold"
            >
              <Save size={20} />
              {loading ? "Saving..." : "Save Exam"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}