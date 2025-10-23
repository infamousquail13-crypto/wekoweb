import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api", // this must match your backend port
});

export const loginUser = (credentials) => API.post("/login", credentials);
export const registerUser = (userData) => API.post("/register", userData);
