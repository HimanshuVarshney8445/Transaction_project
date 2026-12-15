import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL?.trim();

const api = axios.create({
  baseURL: apiUrl
    ? `${apiUrl.replace(/\/+$/, "")}/api`
    : "http://localhost:5000/api",
});

export default api;
