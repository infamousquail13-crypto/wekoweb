// src/pages/StudentDashboard.jsx
import { useState, useEffect } from "react";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import ClassCard from "../components/ClassCard";
import { getStudentClasses, leaveClass } from "../api/class";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [classCode, setClassCode] = useState("");
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  // Fetch all classes the student has joined
  const fetchStudentClasses = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/classes/student-classes",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // ✅ Filter out archived classes from main dashboard
      setClasses(res.data.filter(cls => !cls.archived));
    } catch (err) {
      console.error("Error fetching student classes:", err);
    }
  };

  useEffect(() => {
    fetchStudentClasses();
  }, []);

  // Handle join class
  const handleJoinClass = async () => {
    if (!classCode.trim()) return;
    setLoading(true);
    try {
      await axios.post(
        "http://localhost:5000/api/classes/join",
        { classCode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowJoinModal(false);
      setClassCode("");
      fetchStudentClasses(); // refresh list
    } catch (err) {
      console.error("Join class failed:", err.response?.data || err.message);
      alert(err.response?.data?.message || "Failed to join class");
    } finally {
      setLoading(false);
    }
  };

  // Handle leave class
  const handleLeaveClass = async (classId, className) => {
    if (!window.confirm(`Are you sure you want to leave "${className}"?`)) return;
  
    try {
      await axios.post(
        `http://localhost:5000/api/classes/${classId}/leave`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClasses((prev) => prev.filter((cls) => cls._id !== classId));
    } catch (err) {
      console.error("Error leaving class:", err);
      alert("Failed to leave class. Try again.");
    }
  };
  

  return (
    <DashboardLayout role="student" onAddClassClick={() => setShowJoinModal(true)}>
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">My Classes</h1>
        <p className="text-gray-600">View and access your enrolled classes</p>
      </div>

      {/* Class Cards Grid */}
      {classes.length === 0 ? (
        <div className="text-center py-20 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border-2 border-dashed border-indigo-200">
          <div className="text-6xl mb-4">🎓</div>
          <h3 className="text-2xl font-bold text-gray-700 mb-2">No Classes Joined</h3>
          <p className="text-gray-500 mb-6">Join your first class using a class code!</p>
          <button
            onClick={() => setShowJoinModal(true)}
            className="px-8 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium shadow-lg hover:shadow-xl transition"
          >
            + Join Class
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {classes
            .filter((cls) => !cls.archived)
            .map((cls) => (
              <ClassCard
                key={cls._id}
                cls={cls}
                onLeave={handleLeaveClass}
                onClick={() => navigate(`/class/${cls._id}`)}
              />
            ))}
        </div>
      )}

      {/* Join Class Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md transform transition-all">
            <h3 className="text-2xl font-bold mb-2 text-gray-800">Join Class</h3>
            <p className="text-gray-600 mb-6">Enter the class code provided by your teacher</p>
            
            <input
              type="text"
              placeholder="Enter class code"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value)}
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 mb-6 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-center text-lg font-bold tracking-wider"
            />
            
            <div className="flex gap-3">
              <button
                onClick={() => setShowJoinModal(false)}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={handleJoinClass}
                disabled={loading}
                className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition shadow-lg hover:shadow-xl"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Joining...
                  </span>
                ) : (
                  "Join Class"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
