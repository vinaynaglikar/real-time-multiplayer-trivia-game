import api from "./api";

export const register = async (username, email, password) => {
  const { data } = await api.post("/auth/register", { username, email, password });
  return data;
};

export const login = async (email, password) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data;
};

export const logout = async () => {
  try {
    await api.post("/auth/logout");
  } finally {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }
};

export const fetchMe = async () => {
  const { data } = await api.get("/auth/me");
  return data;
};
