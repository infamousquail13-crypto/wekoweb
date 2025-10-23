import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom"; // ✅ Fixed import
import DashboardLayout from "./DashboardLayout";
import ClassCard from "../components/ClassCard";
import DeleteConfirmModal from "../components/DeleteConfirmModal";

export default function ArchivedClasses() {
  const navigate = useNavigate(); // ✅ Use the hook
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const token = localStorage.getItem("token");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        // Try dedicated endpoint first
        try {
          const res = await axios.get("http://localhost:5000/api/classes/archived", {
            headers: { Authorization: `Bearer ${token}` },
          });
          setClasses(res.data);
        } catch {
          // Fallback: fetch all and filter
          const res = await axios.get("http://localhost:5000/api/classes/my-classes", {
            headers: { Authorization: `Bearer ${token}` },
          });
          setClasses(res.data.filter((c) => c.archived));
        }
      } catch (e) {
        console.error(e);
        setMessage({ text: "Error loading archived classes", type: "error" });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const showMessage = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  };

  const handleUnarchive = async (id) => {
    try {
      await axios.put(
        `http://localhost:5000/api/classes/${id}/unarchive`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClasses((prev) => prev.filter((c) => c._id !== id));
      showMessage("Class unarchived!");
    } catch (e) {
      console.error(e);
      showMessage("Error unarchiving class", "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/classes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setClasses((prev) => prev.filter((c) => c._id !== id));
      showMessage("Class deleted");
    } catch (e) {
      console.error(e);
      showMessage("Error deleting class", "error");
    }
  };

  return (
    <DashboardLayout role="teacher">
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">📦 Archived Classes</h1>
        <p className="text-gray-600">View and manage your archived classes</p>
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
          <p className="text-gray-500">Classes you archive will appear here</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {classes.map((cls) => (
            <ClassCard
              key={cls._id}
              cls={{ ...cls, className: cls.name }}
              archived
              onUnarchive={handleUnarchive}
              onEdit={() => {}}
              onRequestDelete={(id, name) => setDeleteTarget({ id, name })}
              onClick={() => navigate(`/class/${cls._id}`)}
            />
          ))}
        </div>
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          title="Delete Class"
          message={
            <>
              Are you sure you want to delete <b>{deleteTarget.name}</b>?
            </>
          }
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            await handleDelete(deleteTarget.id);
            setDeleteTarget(null);
          }}
        />
      )}
    </DashboardLayout>
  );
}
