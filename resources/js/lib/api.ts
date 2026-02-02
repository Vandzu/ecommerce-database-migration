import axios from "axios";

export const api = axios.create({
  baseURL: "/",
  headers: {
    "X-Requested-With": "XMLHttpRequest"
  },
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
