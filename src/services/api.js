import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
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
  updateProfile: (data) => API.put('/auth/profile', data),
  checkIn: (data) => API.post('/auth/checkin', data),
};

// ============ JOBS ============
export const jobAPI = {
  getAllJobs: (params) => API.get('/jobs', { params }),
  getJobById: (id) => API.get(`/jobs/${id}`),
  createJob: (data) => API.post('/jobs', data),
  updateJob: (id, data) => API.put(`/jobs/${id}`, data),
  deleteJob: (id) => API.delete(`/jobs/${id}`),
  getMyJobs: () => API.get('/jobs/my-jobs'),
  getMyApplications: () => API.get('/jobs/my-applications'),
  updateApplicationStatus: (id, data) => API.put(`/jobs/applications/${id}/status`, data),
};

// ============ APPLICATIONS ============
export const applicationAPI = {
  createApplication: (data) => API.post('/applications', data),
  getMyApplications: () => API.get('/applications/my-applications'),
  quickApply: (jobId) => API.post(`/applications/quick-apply/${jobId}`),
  getAllApplications: () => API.get('/applications/all'),
};

// ============ MESSAGES ============
export const messageAPI = {
  sendMessage: (data) => API.post('/messages', data),
  getConversations: () => API.get('/messages/conversations'),
  getMessages: (userId, params) => API.get(`/messages/${userId}`, { params }),
  markAsRead: (messageId) => API.put(`/messages/${messageId}/read`),
  deleteMessage: (messageId) => API.delete(`/messages/${messageId}`),
  getUnreadCount: () => API.get('/messages/unread/count'),
};

// ============ PROFILE ============
export const profileAPI = {
  getProfile: () => API.get('/profile/me'),
  getPublicProfile: (userId) => API.get(`/profile/public/${userId}`),
  updateProfile: (data) => API.put('/profile/me', data),
  uploadProfilePicture: (data) => API.post('/profile/profile-picture', data),
  updateCoverPhoto: (data) => API.post('/profile/cover-photo', data),
  addEducation: (data) => API.post('/profile/education', data),
  addCertification: (data) => API.post('/profile/certification', data),
  addLanguage: (data) => API.post('/profile/language', data),
  getSettings: () => API.get('/profile/settings'),
  updateSettings: (data) => API.put('/profile/settings', data),
};

// ============ EMPLOYERS ============
export const employerAPI = {
  verify: (data) => API.post('/employers/verify', data),
  getBlacklist: () => API.get('/employers/blacklist'),
  getProfile: () => API.get('/employers/profile'),
  updateProfile: (data) => API.put('/employers/profile', data),
  getEmployer: (id) => API.get(`/employers/${id}`),
  rate: (id, data) => API.post(`/employers/rate/${id}`, data),
  report: (id, data) => API.post(`/employers/report/${id}`, data),
  getStats: (id) => API.get(`/employers/stats/${id}`),
};

// ============ SOCIAL ============
export const socialAPI = {
  getFeed: () => API.get('/social/feed'),
  createPost: (data) => API.post('/social/posts', data),
  toggleLike: (postId) => API.post(`/social/posts/${postId}/like`),
  addComment: (postId, data) => API.post(`/social/posts/${postId}/comment`, data),
  followUser: (data) => API.post('/social/follow', data),
  getFriends: () => API.get('/social/friends'),
  getNotifications: () => API.get('/social/notifications'),
};

// ============ NOTIFICATIONS ============
export const notificationAPI = {
  getNotifications: () => API.get('/notifications'),
  markAsRead: (id) => API.put(`/notifications/${id}/read`),
  markAllAsRead: () => API.put('/notifications/read-all'),
  deleteNotification: (id) => API.delete(`/notifications/${id}`),
};

// ============ EMERGENCY ============
export const emergencyAPI = {
  trigger: (data) => API.post('/emergency/trigger', data),
  getEmergencies: () => API.get('/emergency'),
  resolve: (id, data) => API.put(`/emergency/${id}/resolve`, data),
  checkIn: (data) => API.post('/emergency/check-in', data),
};

export default API;
