// src/pages/TakeQuizExam.jsx
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import DashboardLayout from "./DashboardLayout";
import { useAuth } from "../context/AuthContext";
import axios from "axios";

export default function TakeQuizExam() {
  const { classId, quizId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [quiz, setQuiz] = useState(location.state?.quiz || null);
  const [classwork, setClasswork] = useState(location.state?.classwork || null);
  const [answers, setAnswers] = useState({});

  // Fetch quiz if page was refreshed
  useEffect(() => {
    if (!quiz) fetchQuiz();
  }, []);

  const fetchQuiz = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:5000/api/quizzes/${quizId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setQuiz(res.data);
    } catch (err) {
      console.error("Error fetching quiz:", err);
    }
  };

  const handleChange = (qIndex, value) => {
    setAnswers(prev => ({ ...prev, [qIndex]: value }));
  };

  const handleSubmit = async () => {
    try {
      const token = localStorage.getItem("token");
      const answersArray = quiz.questions.map((_, i) => answers[i] ?? "");
  
      const response = await axios.post(
        `http://localhost:5000/api/quizzes/${quiz._id}/submit`,
        { answers: answersArray },
        { headers: { Authorization: `Bearer ${token}` } }
      );
  
      if (response.data?.success) {
        alert(`Submitted successfully! Your score: ${response.data.data.score}`);
        navigate(`/class/${classId}/${quiz.isExam ? "exam" : "quiz"}/${quizId}`);
      } else {
        alert(response.data?.message || "Failed to submit quiz");
      }
    } catch (err) {
      console.error("Error submitting quiz:", err);
      alert(err.response?.data?.message || "Error submitting quiz");
    }
  };
  
  
  

  if (!quiz) return <p>Loading quiz...</p>;

  return (
    <DashboardLayout role={user?.role}>
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-6 text-gray-800">
          {quiz.title}
        </h1>

        <div className="space-y-6">
          {quiz.questions?.map((q, index) => (
            <div key={index} className="border rounded-lg p-4 bg-white shadow-sm">
              <h3 className="font-medium text-gray-800 mb-3">
                {index + 1}. {q.questionText}
              </h3>

              {q.type === "multiple-choice" && q.options?.map((opt, i) => (
                <label key={i} className="block mb-2">
                  <input
                    type="radio"
                    name={`q${index}`}
                    value={i}
                    checked={answers[index] == i}
                    onChange={() => handleChange(index, i)}
                  />{" "}
                  {opt}
                </label>
              ))}

              {q.type === "true-false" && ["True", "False"].map(opt => (
                <label key={opt} className="block mb-2">
                  <input
                    type="radio"
                    name={`q${index}`}
                    value={opt}
                    checked={answers[index] == opt}
                    onChange={() => handleChange(index, opt)}
                  />{" "}
                  {opt}
                </label>
              ))}

              {q.type === "identification" && (
                <input
                  type="text"
                  className="border p-2 rounded w-full"
                  value={answers[index] || ""}
                  onChange={(e) => handleChange(index, e.target.value)}
                />
              )}

              {q.type === "essay" && (
                <textarea
                  rows="4"
                  className="border p-2 rounded w-full"
                  value={answers[index] || ""}
                  onChange={(e) => handleChange(index, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-8 text-right">
          <button
            onClick={handleSubmit}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Submit Answers
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
