import { useState, useEffect } from 'react';
import axios from 'axios';

export const useClasswork = (classId, activeTab) => {
  const [classworkList, setClassworkList] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [exams, setExams] = useState([]);

  const fetchClasswork = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `http://localhost:5000/api/classwork/class/${classId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      console.log('📚 All classwork:', response.data);
      
      setClassworkList(response.data);
      
      // Separate by type
      const quizItems = response.data.filter(item => item.classworkType === 'quiz');
      const examItems = response.data.filter(item => item.classworkType === 'exam');
      
      

      setQuizzes(quizItems);
      setExams(examItems);
      
    } catch (err) {
      console.error("Error fetching classwork:", err);
    }
  };

  useEffect(() => {
    if (activeTab === "classwork") {
      fetchClasswork();
    }
  }, [activeTab, classId]);

  return {
    classworkList,
    quizzes,
    exams,
    setClassworkList,
    fetchClasswork
  };
};