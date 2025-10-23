import { useState, useEffect } from 'react';
import axios from 'axios';

export const useClassData = (classId) => {
  const [cls, setCls] = useState(null);
  const [loading, setLoading] = useState(true);
  const [teacherInfo, setTeacherInfo] = useState(null);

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

  return { cls, setCls, loading, teacherInfo };
};