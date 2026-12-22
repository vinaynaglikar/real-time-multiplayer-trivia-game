import api from "./api";

export const getAdminStats = async () => {
  const { data } = await api.get("/admin/stats");
  return data;
};

export const getAllUsers = async () => {
  const { data } = await api.get("/admin/users");
  return data;
};

export const updateUserRole = async (id, role) => {
  const { data } = await api.put(`/admin/users/${id}/role`, { role });
  return data;
};

export const deleteUser = async (id) => {
  const { data } = await api.delete(`/admin/users/${id}`);
  return data;
};

export const getQuestions = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const { data } = await api.get(`/questions${query ? `?${query}` : ""}`);
  return data;
};

export const createQuestion = async (payload) => {
  const { data } = await api.post("/questions", payload);
  return data;
};

export const updateQuestion = async (id, payload) => {
  const { data } = await api.put(`/questions/${id}`, payload);
  return data;
};

export const deleteQuestion = async (id) => {
  const { data } = await api.delete(`/questions/${id}`);
  return data;
};

export const createCategory = async (payload) => {
  const { data } = await api.post("/categories", payload);
  return data;
};

export const updateCategory = async (id, payload) => {
  const { data } = await api.put(`/categories/${id}`, payload);
  return data;
};

export const deleteCategory = async (id) => {
  const { data } = await api.delete(`/categories/${id}`);
  return data;
};

export const getAdminQuizzes = async () => {
  const { data } = await api.get("/quizzes");
  return data;
};

export const createAdminQuiz = async (payload) => {
  const { data } = await api.post("/quizzes", payload);
  return data;
};

export const updateAdminQuiz = async (id, payload) => {
  const { data } = await api.put(`/quizzes/${id}`, payload);
  return data;
};

export const deleteAdminQuiz = async (id) => {
  const { data } = await api.delete(`/quizzes/${id}`);
  return data;
};
