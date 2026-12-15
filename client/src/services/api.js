import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL?.trim();

const api = axios.create({
  baseURL: apiUrl
    ? `${apiUrl.replace(/\/+$/, "")}/api`
    : "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("transaction-auth-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
