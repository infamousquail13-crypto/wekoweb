import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

// Send invitation
export const sendInvitation = (data) => API.post("/invitations/send", data);

// Get invitations
export const getInvitations = () => API.get("/invitations");

// Respond to invitation
export const respondToInvitation = (inviteId, action) => {
  return API.post("/invitations/respond", { inviteId, action });
};
