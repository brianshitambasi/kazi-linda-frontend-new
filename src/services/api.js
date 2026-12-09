import axios from 'axios';

const API = axios.create({
  baseURL: 'https://kazi-linda.onrender.com/api',
  timeout: 60000, // 60 seconds to allow Render to wake up
});

API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// ============ AUTH ============
export const authAPI = {
  login: (data) => API.post('/auth/login', data),
  register: (data) => API.post('/auth/register', data),
  getMe: () => API.get('/auth/me'),
};

// ============ JOBS ============
export const jobAPI = {
  getAll: (params) => API.get('/jobs', { params }),
  getById: (id) => API.get(`/jobs/${id}`),
  create: (data) => API.post('/jobs', data),          // ✅ Fixes EmployerDashboard
  createJob: (data) => API.post('/jobs', data),       // ✅ Fallback alias
  update: (id, data) => API.put(`/jobs/${id}`, data), // ✅ Fixes Edit Job
  delete: (id) => API.delete(`/jobs/${id}`),          // ✅ Fixes Delete Job
  getMyJobs: () => API.get('/jobs/my-jobs'),
  getMyApplications: () => API.get('/jobs/my-applications'),
  updateApplicationStatus: (id, data) => API.put(`/jobs/applications/${id}/status`, data),
};

// ============ APPLICATIONS ============
export const applicationAPI = {
  getMy: () => API.get('/applications/my-applications'),
  create: (data) => API.post('/applications', data),
  quickApply: (jobId) => API.post(`/applications/quick-apply/${jobId}`),
  getAll: () => API.get('/applications/all'),
};

// ============ MESSAGES ============
export const messageAPI = {
  sendMessage: (data) => API.post('/messages', data),
  getConversations: () => API.get('/messages/conversations'),
  getMessages: (userId, params) => API.get(`/messages/${userId}`, { params }),
  markAsRead: (id) => API.put(`/messages/${id}/read`),
  deleteMessage: (id) => API.delete(`/messages/${id}`),
};

// ============ PROFILE ============
export const profileAPI = {
  getProfile: () => API.get('/profile/me'),
  getPublicProfile: (id) => API.get(`/profile/public/${id}`),
  updateProfile: (data) => API.put('/profile/me', data),
  uploadProfilePicture: (data) => API.post('/profile/profile-picture', data),
};

// ============ EMPLOYERS ============
export const employerAPI = {
  verify: (data) => API.post('/employers/verify', data),
  getProfile: () => API.get('/employers/profile'),
  updateProfile: (data) => API.put('/employers/profile', data),
  getEmployer: (id) => API.get(`/employers/${id}`),
};

// ============ SOCIAL ============
export const socialAPI = {
  getFeed: () => API.get('/social/feed'),
  createPost: (data) => API.post('/social/posts', data),
};

// ============ NOTIFICATIONS ============
export const notificationAPI = {
  getNotifications: () => API.get('/notifications'),
  markAllAsRead: () => API.put('/notifications/read-all'),
};

export default API;

// Append these to the end of api.js
export const followAPI = {
  accept: (connectionId) => API.post(`/social/follow/${connectionId}/accept`),
  reject: (connectionId) => API.post(`/social/follow/${connectionId}/reject`),
};
