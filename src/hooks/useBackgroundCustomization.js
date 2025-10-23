import { useState } from 'react';
import axios from 'axios';

export const useBackgroundCustomization = (classId) => {
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSaveBackground = async (setCls) => {
    if (!selectedFile) return;
    setSaving(true);
    
    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("background", selectedFile);

      const res = await axios.put(
        `http://localhost:5000/api/classes/${classId}/background`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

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
      alert("Failed to update background.");
    } finally {
      setSaving(false);
    }
  };

  return {
    showCustomizeModal,
    setShowCustomizeModal,
    selectedFile,
    previewUrl,
    saving,
    handleFileChange,
    handleSaveBackground
  };
};