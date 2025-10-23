import React, { useEffect, useState, useContext } from "react";
import { useParams } from "react-router-dom";
import axios from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function ExamDetail() {
  const { quizId } = useParams();
  const { user } = useContext(AuthContext);
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState(null);

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const res = await axios.get(`/quiz/detail/${quizId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setExam(res.data);
      } catch (err) {
        console.error("Error fetching exam:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchExam();
  }, [quizId]);

  const handleChange = (qIndex, value) => {
    setAnswers((prev) => ({ ...prev, [qIndex]: value }));
  };

  const handleSubmit = async () => {
    if (!exam) return;

    try {
      const formattedAnswers = exam.questions.map((_, idx) => answers[idx] || "");
      const res = await axios.post(
        `/quiz/${quizId}/submit`,
        { answers: formattedAnswers },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      setScore(res.data.score);
      setSubmitted(true);
      alert("Exam submitted successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Error submitting exam.");
    }
  };

  if (loading) return <p className="text-center mt-8">Loading exam...</p>;
  if (!exam) return <p className="text-center mt-8">Exam not found.</p>;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md mt-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">{exam.title}</h1>
      <p className="text-gray-600 mb-4">{exam.description}</p>

      <div className="space-y-6">
        {exam.questions.map((q, idx) => (
          <div key={idx} className="border-b pb-4">
            <h3 className="font-semibold text-gray-800 mb-2">
              {idx + 1}. {q.question}
            </h3>

            {q.type === "multiple-choice" && (
              <div className="space-y-2">
                {q.options.map((opt, i) => (
                  <label key={i} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name={`q-${idx}`}
                      value={opt}
                      checked={answers[idx] === opt}
                      onChange={(e) => handleChange(idx, e.target.value)}
                      disabled={submitted}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.type === "true-false" && (
              <div className="flex space-x-4">
                {["True", "False"].map((opt) => (
                  <label key={opt} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name={`q-${idx}`}
                      value={opt}
                      checked={answers[idx] === opt}
                      onChange={(e) => handleChange(idx, e.target.value)}
                      disabled={submitted}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.type === "identification" && (
              <input
                type="text"
                placeholder="Type your answer..."
                value={answers[idx] || ""}
                onChange={(e) => handleChange(idx, e.target.value)}
                className="border rounded p-2 w-full"
                disabled={submitted}
              />
            )}

            {q.type === "essay" && (
              <textarea
                placeholder="Write your essay answer..."
                value={answers[idx] || ""}
                onChange={(e) => handleChange(idx, e.target.value)}
                className="border rounded p-2 w-full min-h-[120px]"
                disabled={submitted}
              />
            )}
          </div>
        ))}
      </div>

      {!submitted ? (
        <button
          onClick={handleSubmit}
          className="mt-6 bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition"
        >
          Submit Exam
        </button>
      ) : (
        <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded text-green-800">
          <p className="font-semibold">You scored: {score} / {exam.questions.length}</p>
          <p>Thank you for submitting your exam.</p>
        </div>
      )}
    </div>
  );
}
