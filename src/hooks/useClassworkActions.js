import { useState } from 'react';
import axios from 'axios';
import { useAuth } from "../context/AuthContext"; // adjust path if needed

export const useClassworkActions = (classId, fetchClasswork, cls) => {
  const [showClassworkForm, setShowClassworkForm] = useState(false);
  const [classworkType, setClassworkType] = useState("assignment");
  const [menuOpen, setMenuOpen] = useState(null);

  const { user } = useAuth(); // logged-in user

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
    if (dueDate && dueTime) {
      const combinedDue = new Date(`${dueDate}T${dueTime}`).toISOString();
      formData.append("dueDate", combinedDue);
    }

    if (form.attachments?.files) {
      for (let i = 0; i < form.attachments.files.length; i++) {
        formData.append("attachments", form.attachments.files[i]);
      }
    }

    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/api/classwork/add", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });

      setShowClassworkForm(false);
      await fetchClasswork(); // Refresh list
    } catch (err) {
      console.error("Error submitting classwork:", err);
    }
  };

  const handleDeleteClasswork = async (e, cw) => {
    e.stopPropagation();

    console.log("🗑️ Attempting to delete:", {
      id: cw._id,
      type: cw.classworkType,
      title: cw.title
    });

    // ✅ Updated authorization check
    const isAllowed =
      (cw.createdBy?._id || cw.createdBy) === (user?._id || user?.id) ||
      (cls?.teacher?._id || cls?.teacher) === (user?._id || user?.id);

    if (!isAllowed) {
      alert("You are not authorized to delete this item.");
      return;
    }

    if (!confirm(`Are you sure you want to delete "${cw.title}"?`)) return;

    try {
      const token = localStorage.getItem("token");
      let endpoint = "";

      if (cw.classworkType === "assignment" || cw.classworkType === "material") {
        // Delete from Classwork collection
        endpoint = `http://localhost:5000/api/classwork/${cw._id}`;
        console.log("📝 Deleting assignment/material from:", endpoint);
      } else if (cw.classworkType === "quiz" || cw.classworkType === "exam") {
        // Delete classwork entry
        await axios.delete(`http://localhost:5000/api/classwork/${cw._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log("✅ Deleted classwork entry for quiz/exam");

        // Find and delete corresponding quiz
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

        await fetchClasswork();
        setMenuOpen(null);
        return;
      }

      // Delete assignment/material
      await axios.delete(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log(`✅ ${cw.classworkType} deleted successfully`);

      await fetchClasswork();
      setMenuOpen(null);

    } catch (err) {
      console.error("❌ Failed to delete:", err.response?.data || err);
      alert(err.response?.data?.message || "Failed to delete item. Check console for details.");
    }
  };

  return {
    showClassworkForm,
    setShowClassworkForm,
    classworkType,
    setClassworkType,
    menuOpen,
    setMenuOpen,
    handleClassworkSubmit,
    handleDeleteClasswork
  };
};
