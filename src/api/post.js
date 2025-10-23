// api/posts.js
import axios from "axios";

const API = axios.create({ baseURL: "http://localhost:5000/api" });

API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

export const getPosts = (classId) => API.get(`/posts/${classId}`);

export const createPost = (classId, formData) =>
  API.post(`/posts/${classId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const deletePost = (postId) => API.delete(`/posts/${postId}`);
