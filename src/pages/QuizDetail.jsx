// src/pages/QuizDetail.jsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../api/axios"; // Use your Axios instance with baseURL

export default function QuizDetail() {
  const { quizId } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentAnswers, setStudentAnswers] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);
  const [isTeacher, setIsTeacher] = useState(false);

  const userId = localStorage.getItem("userId");
  const role = localStorage.getItem("role"); // "teacher" or "student"

  useEffect(() => {
    setIsTeacher(role === "teacher");
  }, [role]);

  // Fetch quiz and submissions
  useEffect(() => {
    const fetchQuizData = async () => {
      try {
        // Fetch quiz details
        const quizRes = await API.get(`/quizzes/detail/${quizId}`);
        const quizData = quizRes.data;
        console.log("📘 Full quiz data:", quizData);

        setQuiz(quizData);

        // Initialize student answers array
        setStudentAnswers(Array(quizData.questions?.length || 0).fill(null));

        // Fetch submissions
        const submissionsRes = await API.get(`/quizzes/${quizId}/submissions`);
        if (role === "teacher") {
          setSubmissions(
            Array.isArray(submissionsRes.data.submissions)
              ? submissionsRes.data.submissions
              : []
          );
        } else {
          // Student sees only their own submission
          const mySubmission = Array.isArray(submissionsRes.data.submissions)
            ? submissionsRes.data.submissions.find((s) => s.student?._id === userId)
            : null;
          if (mySubmission) {
            setStudentAnswers(mySubmission.answers || []);
            setSubmitted(true);
            setScore(mySubmission.score || 0);
          }
        }
      } catch (err) {
        console.error("Error fetching quiz data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchQuizData();
  }, [quizId, role, userId]);

  if (loading) return <p className="p-4">Loading quiz...</p>;
  if (!quiz) return <p className="p-4">Quiz not found.</p>;

  const handleAnswerChange = (questionIndex, optionIndex) => {
    if (submitted) return; // cannot change after submission
    const updatedAnswers = [...studentAnswers];
    updatedAnswers[questionIndex] = optionIndex;
    setStudentAnswers(updatedAnswers);
  };

  const handleSubmit = async () => {
    try {
      const res = await API.post(`/quizzes/${quizId}/submit`, { answers: studentAnswers });
      alert(`Quiz submitted! Score: ${res.data.score}/${quiz.questions?.length || 0}`);
      setScore(res.data.score);
      setSubmitted(true);
    } catch (err) {
      console.error("Submission error:", err);
      alert(err.response?.data?.message || "Error submitting quiz");
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Quiz Info */}
      <h1 className="text-2xl font-bold text-indigo-600 mb-2">{quiz.title}</h1>
      <p className="text-gray-700 mb-2">{quiz.description}</p>
      {quiz.dueDate && (
        <p className="text-sm text-gray-500 mb-6">
          Due: {new Date(quiz.dueDate).toLocaleDateString()}
        </p>
      )}

      {/* Quiz Questions */}
      <h2 className="text-xl font-semibold mb-3">Quiz Questions</h2>
      <div className="mb-8">
        {quiz.questions?.length > 0 ? (
          quiz.questions.map((q, idx) => (
            <div
              key={idx}
              className="bg-gray-50 border rounded-lg p-4 mb-3 shadow-sm"
            >
              <p className="font-medium text-gray-800 mb-2">
                {idx + 1}. {q.questionText}
              </p>
              <ul className="list-disc list-inside text-gray-600">
                {q.options?.map((opt, i) => {
                  const isSelected = studentAnswers[idx] === i;
                  const isCorrect = i === q.correctAnswer;
                  return (
                    <li
                      key={i}
                      className={`cursor-pointer ${
                        submitted
                          ? isCorrect
                            ? "font-bold text-green-600"
                            : isSelected
                            ? "bg-red-100 text-red-600"
                            : ""
                          : isSelected
                          ? "bg-indigo-100"
                          : ""
                      }`}
                      onClick={() => handleAnswerChange(idx, i)}
                    >
                      {opt}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        ) : (
          <p>No questions added yet.</p>
        )}
      </div>

      {/* Submit button for student */}
      {!isTeacher && !submitted && studentAnswers.length > 0 && (
        <button
          onClick={handleSubmit}
          className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
        >
          Submit Quiz
        </button>
      )}

      {/* Student Score */}
      {!isTeacher && submitted && score !== null && (
        <p className="mt-4 font-semibold text-indigo-600">
          Your Score: {score}/{quiz.questions?.length || 0}
        </p>
      )}

      {/* Teacher view: Student Submissions */}
      {isTeacher && submissions.length > 0 && (
        <>
          <h2 className="text-xl font-semibold mb-3 mt-8">Student Submissions</h2>
          <div className="overflow-x-auto border rounded-lg shadow">
            <table className="min-w-full bg-white">
              <thead className="bg-indigo-600 text-white">
                <tr>
                  <th className="py-2 px-4 text-left">Student</th>
                  <th className="py-2 px-4 text-left">Email</th>
                  <th className="py-2 px-4 text-left">Score</th>
                  <th className="py-2 px-4 text-left">Answers</th>
                  <th className="py-2 px-4 text-left">Submitted At</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((s, idx) => (
                  <tr key={idx} className="border-b last:border-none hover:bg-gray-50">
                    <td className="py-2 px-4">{s.student?.fullName || "Unknown"}</td>
                    <td className="py-2 px-4">{s.student?.email || "No email"}</td>
                    <td className="py-2 px-4 font-semibold text-indigo-600">
                      {s.score}/{quiz.questions?.length || 0}
                    </td>
                    <td className="py-2 px-4">
                      {s.answers?.map((a, i) => (
                        <span
                          key={i}
                          className={`inline-block px-2 py-1 rounded text-xs mr-1 ${
                            a === quiz.questions?.[i]?.correctAnswer
                              ? "bg-green-100 text-green-600"
                              : "bg-red-100 text-red-600"
                          }`}
                        >
                          Q{i + 1}: {quiz.questions?.[i]?.options?.[a] || "—"}
                        </span>
                      ))}
                    </td>
                    <td className="py-2 px-4 text-sm text-gray-500">
                      {new Date(s.submittedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
