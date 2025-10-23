import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "./DashboardLayout";
import ClassCard from "../components/ClassCard";

export default function StudentArchivedClasses() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchArchivedClasses();
  }, []);

  const fetchArchivedClasses = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        "http://localhost:5000/api/classes/student-classes",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Filter only archived classes
      const archivedClasses = res.data.filter((cls) => cls.archived === true);
      setClasses(archivedClasses);
    } catch (err) {
      console.error("Error fetching archived classes:", err);
      showMessage("Error loading archived classes", "error");
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  };

  return (
    <DashboardLayout role="student">
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">📦 Archived Classes</h1>
        <p className="text-gray-600">View your archived classes (read-only)</p>
      </div>

      {/* Message Toast */}
      {message && (
        <div
          className={`mb-6 px-6 py-4 rounded-xl text-white shadow-lg flex items-center gap-3 ${
            message.type === "error" ? "bg-red-500" : "bg-green-500"
          }`}
        >
          <span className="text-2xl">{message.type === "error" ? "❌" : "✅"}</span>
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      {/* Class Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-indigo-600"></div>
        </div>
      ) : classes.length === 0 ? (
        <div className="text-center py-20 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-dashed border-gray-300">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-2xl font-bold text-gray-700 mb-2">No Archived Classes</h3>
          <p className="text-gray-500">Classes archived by teachers will appear here</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {classes.map((cls) => (
            <ClassCard
              key={cls._id}
              cls={cls}
              archived={true}
              onClick={() => navigate(`/class/${cls._id}`)}
            />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
