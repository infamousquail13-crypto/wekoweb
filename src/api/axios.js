import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Add Authorization header for all requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token"); // assuming you store JWT here
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Classes API
export const addClass = (classData) => API.post("/classes/add", classData);
export const getMyClasses = () => API.get("/classes");
export const deleteClass = (classId) => API.delete(`/classes/${classId}`);
export const fetchPeople = (classId) => API.get(`/classes/${classId}/people`);

// Invitations API
export const sendInvite = (data) => API.post("/invitations/send", data);
export const getMyInvites = () => API.get("/invitations/my-invites");
export const acceptInvite = (id) => API.post(`/invitations/${id}/accept`);
export const rejectInvite = (id) => API.post(`/invitations/${id}/reject`);

export default API;
