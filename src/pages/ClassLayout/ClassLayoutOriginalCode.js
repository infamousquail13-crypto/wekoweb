// src/pages/ClassLayout.jsx
import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import DashboardLayout from "../DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import ClassFeed from "./ClassFeedTab";
import { sendInvitation } from "../../api/invitation";
import PeopleTab from "./PeopleTab";
import AttendanceTab from "./AttendanceTab";
import PrivateMessagesTab from "./PrivateMessagesTab";
import GradesTab from "./GradesTab";
import ClassworkTab from "./ClassworkTab";

import { Home, ClipboardList, Users, CalendarCheck, MessageSquare, BarChart3 } from "lucide-react";

export default function ClassLayout() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cls, setCls] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("stream");
  const [copied, setCopied] = useState(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [classworkList, setClassworkList] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [exams, setExams] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showClassworkForm, setShowClassworkForm] = useState(false);
  const [teacherInfo, setTeacherInfo] = useState(null);
  const [classworkType, setClassworkType] = useState("assignment");
  const [people, setPeople] = useState({ teacher: null, students: [] });
  const modalRef = useRef(null);
  const [isArchived, setIsArchived] = useState(false);

  // ✅ New: State for chat recipient
  const [messageRecipientId, setMessageRecipientId] = useState(null);

  // TEACHER INVITE CO-TEACHER ON HIS CLASS
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [message, setMessage] = useState(null);

  // --- New state for menus & editing ---
  const [menuOpen, setMenuOpen] = useState(null);
  const menusRef = useRef({});
  const [editingCW, setEditingCW] = useState(null);
  const editModalRef = useRef(null);

  // Edit form states
  const [editTitle, setEditTitle] = useState("");
  const [editInstructions, setEditInstructions] = useState("");
  const [editPoints, setEditPoints] = useState(100);
  const [editDueDate, setEditDueDate] = useState("");
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [removeAttachments, setRemoveAttachments] = useState([]);
  const [editNewFiles, setEditNewFiles] = useState([]);

  // ✅ Handler for "Message" button in PeopleTab
  const handleMessageUser = (userId) => {
    setMessageRecipientId(userId);
    setActiveTab("chats");
  };

  const handleSendInvite = async () => {
    if (!inviteEmail.trim()) return;
    try {
      await sendInvitation({ classId: cls._id, email: inviteEmail });
      setMessage({ text: "Invitation sent successfully!", type: "success" });
      setShowInviteModal(false);
      setInviteEmail("");
    } catch (err) {
      console.error("Error sending invite:", err);
      setMessage({ text: "Failed to send invitation.", type: "error" });
    }
  };

  // Close add-classwork modal if clicked outside
  useEffect(() => {
    if (!showClassworkForm) return;
    function handleClickOutside(e) {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        setShowClassworkForm(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showClassworkForm]);

  // Close edit modal if clicked outside
  useEffect(() => {
    if (!editingCW) return;
    function handleClickOutside(e) {
      if (editModalRef.current && !editModalRef.current.contains(e.target)) {
        setEditingCW(null);
        setMenuOpen(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [editingCW]);

  // Global click handler to close any open menu when clicking outside
  useEffect(() => {
    function handleDocClick(e) {
      const anyContains = Object.values(menusRef.current).some((r) => (r ? r.contains(e.target) : false));
      if (!anyContains) {
        setMenuOpen(null);
      }
    }
    document.addEventListener("mousedown", handleDocClick);
    return () => document.removeEventListener("mousedown", handleDocClick);
  }, []);

  // Fetch class people
  useEffect(() => {
    const fetchPeople = async () => {
      try {
        const response = await axios.get(`/api/class/${classId}/people`);
        setPeople(response.data);
      } catch (err) {
        console.error("Error fetching people:", err);
      }
    };
    fetchPeople();
  }, [classId]);

  // Fetch class details
  useEffect(() => {
    const fetchClass = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`http://localhost:5000/api/classes/${classId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const classData = {
          ...res.data,
          backgroundImage: res.data.backgroundImage?.startsWith("/uploads")
            ? `http://localhost:5000${res.data.backgroundImage}`
            : res.data.backgroundImage,
        };

        setCls(classData);

        // ✅ Check if class is archived
      setIsArchived(classData.isArchived || false);
      console.log('📦 Class archived status:', classData.isArchived);

        // Fetch teacher info
        const teacherRes = await axios.get(`http://localhost:5000/api/users/${res.data.teacher}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTeacherInfo(teacherRes.data);
      } catch (err) {
        console.error("Error fetching class:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchClass();
  }, [classId]);

  // fetchClasswork extracted so we can call it after edit/delete
  const fetchClasswork = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`http://localhost:5000/api/classwork/class/${classId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      console.log('📚 All classwork fetched:', response.data);
      
      // Set complete list
      setClassworkList(response.data);
      
      // ✅ Extract and separate by type
      const quizItems = response.data.filter(item => item.classworkType === 'quiz');
      const examItems = response.data.filter(item => item.classworkType === 'exam');
      
      console.log('📝 Assignments:', response.data.filter(i => i.classworkType === 'assignment').length);
      console.log('❓ Quizzes:', quizItems.length);
      console.log('📋 Exams:', examItems.length);
      
      setQuizzes(quizItems);
      setExams(examItems);  // ✅ CRITICAL: Set exams state!
      
    } catch (err) {
      console.error("Error fetching classwork:", err);
    }
  };

  // I COMMENTED THIS 10/22/2025 AT 12:35 AM 
  // const fetchQuizzes = async () => {
  //   try {
  //     const token = localStorage.getItem("token");
  //     const res = await axios.get(`http://localhost:5000/api/quizzes/class/${classId}/all`, {
  //       headers: { Authorization: `Bearer ${token}` },
  //     });
  //     setQuizzes(res.data || []);
  //   } catch (err) {
  //     console.error("Error fetching quizzes:", err);
  //   }
  // }; 

  // Fetch classwork & quizzes
  useEffect(() => {
    if (activeTab === "classwork") {
      fetchClasswork();
      // fetchQuizzes(); i commented this on 12:35 am 10/22/2025 
    }
  }, [activeTab, classId]);

  // Copy class code
  const handleCopy = () => {
    if (cls?.classCode) {
      navigator.clipboard.writeText(cls.classCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSaveBackground = async () => {
    if (!selectedFile) return;
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("background", selectedFile);

      const res = await axios.put(`http://localhost:5000/api/classes/${classId}/background`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setCls((prev) => ({
        ...prev,
        backgroundImage: res.data.backgroundImage?.startsWith("/uploads")
          ? `http://localhost:5000${res.data.backgroundImage}`
          : res.data.backgroundImage,
      }));

      setShowCustomizeModal(false);
      setSelectedFile(null);
      setPreviewUrl(null);
    } catch (err) {
      console.error("Failed to update background:", err);
      alert("Failed to update background. Check console for details.");
    } finally {
      setSaving(false);
    }
  };

  // Submit classwork
  const handleClassworkSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;

    const formData = new FormData();
    formData.append("classId", classId);
    formData.append("classworkType", classworkType);
    formData.append("title", form.title.value);
    formData.append("instructions", form.instructions.value);
    formData.append("points", Math.max(0, parseInt(form.points.value) || 0));

    const dueDate = form.dueDate.value;
    const dueTime = form.dueTime.value;
    let combinedDue = "";
    if (dueDate && dueTime) {
      combinedDue = new Date(`${dueDate}T${dueTime}`).toISOString();
    }
    formData.append("dueDate", combinedDue);

    if (form.attachments?.files) {
      for (let i = 0; i < form.attachments.files.length; i++) {
        formData.append("attachments", form.attachments.files[i]);
      }
    }

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post("http://localhost:5000/api/classwork/add", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });

      setClassworkList((prev) => [...prev, res.data]);
      setShowClassworkForm(false);
    } catch (err) {
      console.error("Error submitting classwork:", err);
    }
  };

  const openMenuFor = (id) => {
    setMenuOpen((prev) => (prev === id ? null : id));
  };

  const handleEditClick = (e, cw) => {
    e.stopPropagation();
    setMenuOpen(null);
    setEditingCW(cw);
    setEditTitle(cw.title || "");
    setEditInstructions(cw.instructions || "");
    setEditPoints(cw.points ?? 100);
    setEditDueDate(cw.dueDate ? new Date(cw.dueDate).toISOString().slice(0, 10) : "");
    setExistingAttachments(cw.attachments?.map((a, idx) => {
      if (typeof a === "string") {
        return { id: a, originalName: a.split("/").pop(), filePath: a };
      }
      return a;
    }) || []);
    setRemoveAttachments([]);
    setEditNewFiles([]);
  };

  const handleEditAttachmentsChange = (e) => {
    setEditNewFiles(Array.from(e.target.files));
  };

  const toggleRemoveAttachment = (att) => {
    const identifier = att.id ?? att.filePath ?? att.originalName;
    setRemoveAttachments((prev) =>
      prev.includes(identifier) ? prev.filter((x) => x !== identifier) : [...prev, identifier]
    );
  };

  const handleUpdateClasswork = (e, item) => {
    e.stopPropagation();

    if (item.classworkType === "assignment" || item.classworkType === "material") {
      setClassworkType(item.classworkType);
      setEditingCW(item);
      setEditTitle(item.title || "");
      setEditInstructions(item.instructions || "");
      setEditPoints(item.points || 0);
      setEditDueDate(item.dueDate ? new Date(item.dueDate).toISOString().split("T")[0] : "");
      setShowClassworkForm(true);
    } else if (item.classworkType === "quiz") {
      navigate(`/class/${item.classId}/quiz/${item._id}/edit`);
    } else if (item.classworkType === "exam") {
      navigate(`/class/${item.classId}/exam/${item._id}/edit`);
    }
  };

  const handleDeleteClasswork = async (e, cw) => {
    e.stopPropagation();
  
    console.log("🗑️ Attempting to delete:", {
      id: cw._id,
      type: cw.classworkType,
      title: cw.title
    });
  
    const isAllowed = cw.createdBy === user?._id || cls.teacher === user?._id;
    if (!isAllowed) {
      alert("You are not authorized to delete this item.");
      return;
    }
  
    if (!confirm(`Are you sure you want to delete "${cw.title}"?`)) return;
  
    try {
      const token = localStorage.getItem("token");
      let endpoint = "";
  
      // ✅ FIX: Determine correct endpoint based on type
      if (cw.classworkType === "assignment" || cw.classworkType === "material") {
        // Delete from Classwork collection
        endpoint = `http://localhost:5000/api/classwork/${cw._id}`;
        console.log("📝 Deleting assignment/material from:", endpoint);
      } else if (cw.classworkType === "quiz" || cw.classworkType === "exam") {
        // ✅ CRITICAL: For quiz/exam, we need to:
        // 1. Delete the Classwork entry
        // 2. Find and delete the corresponding Quiz entry
        
        // First, delete the classwork entry
        await axios.delete(`http://localhost:5000/api/classwork/${cw._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log("✅ Deleted classwork entry for quiz/exam");
        
        // Then fetch and delete the corresponding quiz
        // The quiz might not have the same ID, so we search by title and classId
        try {
          const quizRes = await axios.get(
            `http://localhost:5000/api/quizzes/class/${classId}/all`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          
          const matchingQuiz = quizRes.data.find(q => q.title === cw.title);
          if (matchingQuiz) {
            await axios.delete(`http://localhost:5000/api/quizzes/${matchingQuiz._id}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            console.log("✅ Deleted corresponding quiz:", matchingQuiz._id);
          }
        } catch (quizErr) {
          console.log("⚠️ Could not delete quiz entry (might not exist):", quizErr);
        }
        
        // Refresh and return early
        await fetchClasswork();
        setMenuOpen(null);
        return;
      }
  
      // Delete for assignment/material
      await axios.delete(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
  
      console.log(`✅ ${cw.classworkType} deleted successfully`);
  
      // Refresh the list
      await fetchClasswork();
      setMenuOpen(null);
      
    } catch (err) {
      console.error("❌ Failed to delete:", err.response?.data || err);
      alert(err.response?.data?.message || "Failed to delete item. Check console for details.");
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
    { key: "grades", label: "Grades", icon: <BarChart3 size={18} /> },
  ];

  return (
    <DashboardLayout role={user?.role}>
      <div className="max-w-6xl mx-auto relative">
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
          {isClassTeacher && (
            <button
              className="absolute top-4 right-4 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
              onClick={() => setShowCustomizeModal(true)}
            >
              Customize
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="border-b mb-6 flex flex-wrap space-x-4 items-center font-semibold">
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

            {activeTab === "classwork" &&  (
              <ClassworkTab
                classId={classId}
                isClassTeacher={isClassTeacher}
                classworkList={classworkList}
                quizzes={quizzes}
                showDropdown={showDropdown}
                setShowDropdown={setShowDropdown}
                setClassworkType={setClassworkType}
                setShowClassworkForm={setShowClassworkForm}
                menuOpen={menuOpen}
                menusRef={menusRef}
                openMenuFor={openMenuFor}
                handleEditClick={handleEditClick}
                handleDeleteClasswork={handleDeleteClasswork}
    
              />
            )}

            {/* ✅ People Tab with Message Handler */}
            {activeTab === "people" && (
              <PeopleTab 
                classId={classId} 
                cls={cls} 
                user={user}
                onMessageUser={handleMessageUser}
              />
            )}

            {/* ✅ Attendance Tab */}
            {activeTab === "attendance" && <AttendanceTab classId={classId} />}

            {/* ✅ Chat Tab with Initial Recipient */}
            {activeTab === "chats" && (
              <PrivateMessagesTab 
                classId={classId}
                initialRecipientId={messageRecipientId}
              />
            )}

            {/* Grades */}
            {activeTab === "grades" && <GradesTab classId={classId} />}
          </div>
        </div>
      </div>

      {/* Add Classwork Modal */}
      {showClassworkForm && (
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
      {editingCW && (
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