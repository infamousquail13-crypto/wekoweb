// src/pages/ClassLayout.jsx
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios"; // ✅ Add this import
import DashboardLayout from "../DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import ClassFeed from "./ClassFeedTab";
import ClassworkTab from "./ClassworkTab";
import PeopleTab from "./PeopleTab";
import AttendanceTab from "./AttendanceTab";
import PrivateMessagesTab from "./PrivateMessagesTab";
import GradesTab from "./GradesTab";

import { useClassData } from "../../hooks/useClassData";
import { useClasswork } from "../../hooks/useClasswork";
import { useClassworkActions } from "../../hooks/useClassworkActions";
import { useBackgroundCustomization } from "../../hooks/useBackgroundCustomization";

import { Home, ClipboardList, Users, CalendarCheck, MessageSquare, BarChart3 } from "lucide-react";

export default function ClassLayout() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // ✅ declare first before using in hooks
  const [activeTab, setActiveTab] = useState("stream");

  const { cls, setCls, loading, teacherInfo } = useClassData(classId);
  const { classworkList, quizzes, exams, setClassworkList, fetchClasswork } = useClasswork(classId, activeTab);

  const [copied, setCopied] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [people, setPeople] = useState({ teacher: null, students: [] });
  const modalRef = useRef(null);
  const [isArchived, setIsArchived] = useState(false);
  const [messageRecipientId, setMessageRecipientId] = useState(null);
  const menusRef = useRef({});
  const [editingCW, setEditingCW] = useState(null);
  const editModalRef = useRef(null);
  const [editTitle, setEditTitle] = useState("");
  const [editInstructions, setEditInstructions] = useState("");
  const [editPoints, setEditPoints] = useState(100);
  const [editDueDate, setEditDueDate] = useState("");
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [removeAttachments, setRemoveAttachments] = useState([]);
  const [editNewFiles, setEditNewFiles] = useState([]);

  const {
    showClassworkForm,
    setShowClassworkForm,
    classworkType,
    setClassworkType,
    menuOpen,
    setMenuOpen,
    handleClassworkSubmit,
    handleDeleteClasswork
  } = useClassworkActions(classId, fetchClasswork);

  const {
    showCustomizeModal,
    setShowCustomizeModal,
    previewUrl,
    saving,
    handleFileChange,
    handleSaveBackground
  } = useBackgroundCustomization(classId);


  

  // Copy class code
  const handleCopy = () => {
    if (cls?.classCode) {
      navigator.clipboard.writeText(cls.classCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) return <p>Loading...</p>;
  if (!cls) return <p>Class not found</p>;

  const isClassTeacher = user?._id === cls.teacher || user?.id === cls.teacher;

  const tabs = [
    { key: "stream", label: "Wekoboard", icon: <Home size={18} /> },
    { key: "classwork", label: "Classwork", icon: <ClipboardList size={18} /> },
    { key: "people", label: "People", icon: <Users size={18} /> },
    { key: "attendance", label: "Attendance", icon: <CalendarCheck size={18} /> },
    { key: "chats", label: "Chats", icon: <MessageSquare size={18} /> },
    // { key: "grades", label: "Grades", icon: <BarChart3 size={18} /> },
  ];

  const openMenuFor = (id) => {
    setMenuOpen(menuOpen === id ? null : id);
  };

  const handleMessageUser = (userId) => {
    setMessageRecipientId(userId);
    setActiveTab("chats");
  };

  const handleEditClick = (e, cw) => {
    e.stopPropagation();
    setMenuOpen(null);
    setEditingCW(cw);
    setEditTitle(cw.title || "");
    setEditInstructions(cw.instructions || "");
    setEditPoints(cw.points ?? 100);
    setEditDueDate(cw.dueDate ? new Date(cw.dueDate).toISOString().slice(0, 16) : "");
    setExistingAttachments(cw.attachments?.map((a, idx) => {
      if (typeof a === "string") {
        return { id: a, originalName: a.split("/").pop(), filePath: a };
      }
      return a;
    }) || []);
    setRemoveAttachments([]);
    setEditNewFiles([]);
  };

  const toggleRemoveAttachment = (att) => {
    const identifier = att.id ?? att.filePath ?? att.originalName;
    setRemoveAttachments(prev =>
      prev.includes(identifier)
        ? prev.filter(id => id !== identifier)
        : [...prev, identifier]
    );
  };

  const handleEditAttachmentsChange = (e) => {
    setEditNewFiles(Array.from(e.target.files));
  };

  const handleUpdateClasswork = async (e) => {
    e.preventDefault();
    
    if (!editingCW) return;

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      
      formData.append("title", editTitle);
      formData.append("instructions", editInstructions);
      formData.append("points", editPoints);
      formData.append("dueDate", editDueDate);
      
      // Add existing attachments that are not marked for removal
      const keepAttachments = existingAttachments
        .filter(att => {
          const identifier = att.id ?? att.filePath ?? att.originalName;
          return !removeAttachments.includes(identifier);
        })
        .map(att => att.filePath);
      
      formData.append("existingAttachments", JSON.stringify(keepAttachments));
      
      // Add new files
      editNewFiles.forEach(file => {
        formData.append("attachments", file);
      });

      await axios.put(
        `http://localhost:5000/api/classwork/${editingCW._id}`,
        formData,
        {
          headers:
           {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      alert("Classwork updated successfully!");
      setEditingCW(null);
      fetchClasswork(); // Refresh the list
    } catch (error) {
      console.error("Error updating classwork:", error);
      alert(error.response?.data?.message || "Failed to update classwork");
    }
  };

  return (
    <DashboardLayout role={user?.role}>
      <div className="max-w-6xl mx-auto relative">
        {/* ✅ Archived Banner */}
        {cls.archived && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg mb-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-bold text-yellow-800">
                  📦 This class is archived - Read only mode
                </p>
                <p className="text-xs text-yellow-700 mt-1">
                  {isClassTeacher 
                    ? "You cannot post, edit, or delete content. Students can still view all materials."
                    : "You can view all content but cannot post, submit, or interact."
                  }
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div
          className="rounded-2xl shadow-md mb-6 relative flex items-end"
          style={{
            backgroundImage: cls.backgroundImage ? `url(${cls.backgroundImage})` : "",
            backgroundSize: "cover",
            backgroundPosition: "center",
            minHeight: "250px",
            padding: "16px",
          }}
        >
          <div className="bg-black bg-opacity-40 p-4 w-full rounded-lg">
            <h1 className="text-2xl font-bold text-white">{cls.name}</h1>
            <p className="mt-1 text-white text-sm">
              {cls.subject} • Section {cls.section} • Room {cls.room}
            </p>
          </div>
          {isClassTeacher && !cls.archived && ( // ✅ Only show customize if not archived
            <button
              className="absolute top-4 right-4 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
              onClick={() => setShowCustomizeModal(true)}
            >
              Customize
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="border-b mb-6 flex overflow-x-auto no-scrollbar font-semibold">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 pb-2 px-2 border-b-2 transition-colors ${
                activeTab === tab.key
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-gray-500 hover:text-indigo-500"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Sidebar + Content */}
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <div className="hidden md:block w-48 flex-shrink-0">
            <div className="bg-white border border-indigo-200 rounded-xl shadow p-4 text-center">
              <p className="text-xs font-medium text-gray-500">Class Code</p>
              <p className="text-xl font-bold tracking-widest text-indigo-700">{cls.classCode}</p>
              <button onClick={handleCopy} className="mt-1 text-sm text-indigo-600 hover:underline">
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 bg-white rounded-2xl shadow p-6 min-h-[300px]">
            {activeTab === "stream" && <ClassFeed classId={classId} cls={cls} />}

            {activeTab === "classwork" && (
              <ClassworkTab
                classId={classId}
                isClassTeacher={isClassTeacher}
                classworkList={classworkList}
                exams={exams}
                showDropdown={showDropdown}
                setShowDropdown={setShowDropdown}
                setClassworkType={setClassworkType}
                setShowClassworkForm={setShowClassworkForm}
                menuOpen={menuOpen}
                menusRef={menusRef}
                openMenuFor={openMenuFor}
                handleEditClick={handleEditClick}
                handleDeleteClasswork={handleDeleteClasswork}
                archived={cls.archived} // ✅ Pass archived prop
              />
            )}

            {activeTab === "people" && (
              <PeopleTab 
                classId={classId} 
                cls={cls} 
                user={user}
                onMessageUser={handleMessageUser}
                archived={cls.archived} // ✅ Pass archived prop
              />
            )}

            {activeTab === "attendance" && (
              <AttendanceTab 
                classId={classId}
                archived={cls.archived} // ✅ Pass archived prop
              />
            )}

            {activeTab === "chats" && (
              <PrivateMessagesTab 
                classId={classId}
                initialRecipientId={messageRecipientId}
                archived={cls.archived} // ✅ Pass archived prop
              />
            )}

            {/* Grades */}
            {/* {activeTab === "grades" && <GradesTab classId={classId} />} */}
          </div>
        </div>
      </div>

      {/* Add Classwork Modal */}
      {showClassworkForm && !cls.archived && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div ref={modalRef} className="bg-white rounded-xl p-6 shadow-lg w-full max-w-lg">
            <h2 className="text-xl font-semibold mb-4 capitalize">{classworkType}</h2>
            <form onSubmit={handleClassworkSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Title (Required)</label>
                <input type="text" name="title" required className="w-full border rounded-lg px-3 py-2 mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Instructions (Optional)</label>
                <textarea name="instructions" className="w-full border rounded-lg px-3 py-2 mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Points</label>
                <input type="number" name="points" min="0" defaultValue="100" className="w-full border rounded-lg px-3 py-2 mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                  <input type="date" name="dueDate" className="w-full border rounded-lg px-3 py-2 mt-1" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Time</label>
                  <input type="time" name="dueTime" className="w-full border rounded-lg px-3 py-2 mt-1" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Attachments</label>
                <input type="file" name="attachments" multiple className="w-full border rounded-lg px-3 py-2 mt-1" />
              </div>
              <div className="flex justify-end space-x-3">
                <button type="button" onClick={() => setShowClassworkForm(false)} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">
                  Exit
                </button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Classwork Modal */}
      {editingCW && !cls.archived && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div ref={editModalRef} className="bg-white rounded-xl p-6 shadow-lg w-full max-w-lg">
            <h2 className="text-xl font-semibold mb-4">Edit Classwork</h2>
            <form onSubmit={handleUpdateClasswork} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Title (Required)</label>
                <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required className="w-full border rounded-lg px-3 py-2 mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Instructions (Optional)</label>
                <textarea value={editInstructions} onChange={(e) => setEditInstructions(e.target.value)} className="w-full border rounded-lg px-3 py-2 mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Points</label>
                <input type="number" value={editPoints} onChange={(e) => setEditPoints(e.target.value)} min="0" className="w-full border rounded-lg px-3 py-2 mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Due Date</label>
                <input
                  type="date"
                  value={editDueDate?.slice(0, 10)}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Due Time</label>
                <input
                  type="time"
                  value={editDueDate ? new Date(editDueDate).toTimeString().slice(0,5) : ""}
                  onChange={(e) => setEditDueDate((prev) => {
                    if (!prev) return "";
                    const datePart = prev.slice(0, 10);
                    return new Date(`${datePart}T${e.target.value}`).toISOString();
                  })}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Existing Attachments</label>
                {existingAttachments.length === 0 ? (
                  <p className="text-sm text-gray-500">No attachments</p>
                ) : (
                  <ul className="space-y-2">
                    {existingAttachments.map((att, idx) => {
                      const identifier = att.id ?? att.filePath ?? att.originalName;
                      return (
                        <li key={idx} className="flex items-center justify-between border p-2 rounded">
                          <a href={att.filePath ? `http://localhost:5000${att.filePath}` : "#"} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                            {att.originalName ?? att.filePath?.split("/").pop() ?? identifier}
                          </a>
                          <button
                            type="button"
                            onClick={() => toggleRemoveAttachment(att)}
                            className={`px-2 py-1 text-sm rounded ${removeAttachments.includes(identifier) ? "bg-red-50 text-red-600 border border-red-100" : "bg-gray-100 text-gray-700"}`}
                          >
                            {removeAttachments.includes(identifier) ? "Marked for remove" : "Remove"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Add Attachments (optional)</label>
                <input type="file" multiple onChange={handleEditAttachmentsChange} className="w-full border rounded-lg px-3 py-2 mt-1" />
                <p className="text-xs text-gray-500 mt-1">Adding files will append them to remaining attachments (if backend supports it).</p>
              </div>

              <div className="flex justify-end space-x-3">
                <button type="button" onClick={() => setEditingCW(null)} className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customize Background Modal */}
      {showCustomizeModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-96">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Customize Class Background</h2>
            <input type="file" accept="image/*" onChange={handleFileChange} />
            {previewUrl && (
              <div className="mt-4">
                <p className="text-sm text-gray-600 mb-2">Preview:</p>
                <img src={previewUrl} alt="Preview" className="w-full h-40 object-cover rounded-lg border" />
              </div>
            )}
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCustomizeModal(false);
                  setSelectedFile(null);
                  setPreviewUrl(null);
                }}
                className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
                disabled={saving}
              >
                Cancel
              </button>
              <button onClick={handleSaveBackground} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}