import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";
import ClassCard from "../components/ClassCard";
import EditClassModal from "../components/EditClassModal";
import DeleteConfirmModal from "../components/DeleteConfirmModal";

export default function TeacherDashboard() {
  const navigate = useNavigate();

  const [classes, setClasses] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [message, setMessage] = useState(null);

  const [newClass, setNewClass] = useState({
    name: "",
    subject: "",
    section: "",
    room: "",
  });

  const token = localStorage.getItem("token");

  // ✅ Fetch classes on mount
  useEffect(() => {
    fetchClasses();
  }, [token]);

  // ✅ Fetch all teacher classes
  const fetchClasses = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/api/classes/my-classes", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setClasses(res.data);
    } catch (err) {
      console.error("Error fetching classes:", err);
      showMessage("Error loading classes", "error");
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  };

  // ✅ Add new class
  const handleAddClass = async () => {
    if (!newClass.name.trim()) return;
    try {
      const res = await axios.post(
        "http://localhost:5000/api/classes/add",
        newClass,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClasses((prev) => [...prev, res.data]);
      setNewClass({ name: "", subject: "", section: "", room: "" });
      setShowModal(false);
      showMessage("Class added successfully!");
    } catch (err) {
      console.error("Error adding class:", err);
      showMessage("Error adding class", "error");
    }
  };

  // ✅ Delete class
  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/classes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setClasses((prev) => prev.filter((cls) => cls._id !== id));
      showMessage("Class deleted successfully!");
    } catch (err) {
      console.error("Error deleting class:", err);
      showMessage("Error deleting class", "error");
    }
  };

  // ✅ Archive class
  const handleArchive = async (id) => {
    try {
      await axios.put(
        `http://localhost:5000/api/classes/${id}/archive`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClasses((prev) =>
        prev.map((c) => (c._id === id ? { ...c, archived: true } : c))
      );
      showMessage("Class archived!");
    } catch (err) {
      console.error("Error archiving class:", err);
      showMessage("Error archiving class", "error");
    }
  };

  const handleEdit = (cls) => setEditingClass(cls);

  // ✅ Update class info
  const handleUpdateClass = async (id, updatedData) => {
    try {
      const res = await axios.put(
        `http://localhost:5000/api/classes/${id}`,
        {
          name: updatedData.className,
          subject: updatedData.subject,
          section: updatedData.section,
          room: updatedData.room,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setClasses((prev) =>
        prev.map((cls) => (cls._id === id ? res.data : cls))
      );
      showMessage("Class updated!");
    } catch (err) {
      console.error("Error updating class:", err);
      showMessage("Error updating class", "error");
    }
  };

  const visibleClasses = classes.filter((c) => !c.archived);

  return (
    <DashboardLayout
      role="teacher"
      onAddClassClick={() => setShowModal(true)}
      onRefreshClasses={fetchClasses}
    >
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">My Classes</h1>
        <p className="text-gray-600">Manage and organize your classes</p>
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
      ) : visibleClasses.length === 0 ? (
        <div className="text-center py-20 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-dashed border-gray-300">
          <div className="text-6xl mb-4">📚</div>
          <h3 className="text-2xl font-bold text-gray-700 mb-2">No Classes Yet</h3>
          <p className="text-gray-500 mb-6">Create your first class to get started!</p>
          <button
            onClick={() => setShowModal(true)}
            className="px-8 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium shadow-lg hover:shadow-xl transition"
          >
            + Create Class
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {visibleClasses.map((cls) => (
            <ClassCard
              key={cls._id}
              cls={{ ...cls, className: cls.name }}
              onArchive={handleArchive}
              onEdit={handleEdit}
              onRequestDelete={(id, name) => setDeleteTarget({ id, name })}
              onClick={() => navigate(`/class/${cls._id}`)} // ✅ Make sure this is present
            />
          ))}
        </div>
      )}

      {/* ✅ Add Class Modal */}
      {showModal && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white p-6 rounded-xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold mb-4">Add New Class</h3>

            <input
              type="text"
              value={newClass.name}
              onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
              placeholder="Class Name"
              className="w-full border rounded p-2 mb-3"
            />
            <input
              type="text"
              value={newClass.section}
              onChange={(e) => setNewClass({ ...newClass, section: e.target.value })}
              placeholder="Section"
              className="w-full border rounded p-2 mb-3"
            />
            <input
              type="text"
              value={newClass.subject}
              onChange={(e) => setNewClass({ ...newClass, subject: e.target.value })}
              placeholder="Subject"
              className="w-full border rounded p-2 mb-3"
            />
            <input
              type="text"
              value={newClass.room}
              onChange={(e) => setNewClass({ ...newClass, room: e.target.value })}
              placeholder="Room"
              className="w-full border rounded p-2 mb-4"
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded bg-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={handleAddClass}
                className="px-4 py-2 rounded bg-indigo-600 text-white"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Edit Modal */}
      {editingClass && (
        <EditClassModal
          isOpen={!!editingClass}
          onClose={() => setEditingClass(null)}
          onSubmit={handleUpdateClass}
          classData={editingClass}
        />
      )}

      {/* ✅ Delete Confirm Modal */}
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
