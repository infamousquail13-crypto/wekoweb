import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Attach token automatically (if saved in localStorage)
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// Add class
export const addClass = (classData) => API.post("/classes/add", classData);

// Get all classes for logged-in teacher (backend uses token to identify teacher)
export const getMyClasses = () => API.get("/classes");

// If you want to fetch by teacherId manually
export const getClassesByTeacher = (teacherId) =>
  API.get(`/classes/teacher/${teacherId}`);

// Delete class
export const deleteClass = (id) => API.delete(`/classes/${id}`);

// ✅ Update class (new function)
export const updateClass = (id, classData) =>
  API.put(`/classes/${id}`, classData);

export const getStudentClasses = () => API.get("/classes/student-classes");

export const leaveClass = (classId) => API.post(`/classes/${classId}/leave`);
