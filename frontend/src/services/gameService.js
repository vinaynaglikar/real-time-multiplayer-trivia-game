import api from "./api";

export const getCategories = async () => {
  const { data } = await api.get("/categories");
  return data;
};

export const getOpenQuizzes = async () => {
  const { data } = await api.get("/quizzes/open");
  return data;
};

export const getLeaderboard = async (limit = 50) => {
  const { data } = await api.get(`/leaderboard?limit=${limit}`);
  return data;
};

export const getMyDashboard = async () => {
  const { data } = await api.get("/users/dashboard");
  return data;
};

export const getMyMatchHistory = async () => {
  const { data } = await api.get("/matches/history");
  return data;
};

export const updateProfile = async (payload) => {
  const { data } = await api.put("/users/profile", payload);
  return data;
};
