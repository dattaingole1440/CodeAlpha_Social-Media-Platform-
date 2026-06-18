/**
 * ConnectHub — API Client
 * Centralized fetch wrapper with JWT auth, error handling, and request helpers.
 */

const API_BASE = '/api';

/**
 * Get the stored JWT token
 */
function getToken() {
  return localStorage.getItem('connecthub_token');
}

/**
 * Set JWT token in storage
 */
function setToken(token) {
  localStorage.setItem('connecthub_token', token);
}

/**
 * Remove JWT token
 */
function removeToken() {
  localStorage.removeItem('connecthub_token');
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
  return !!getToken();
}

/**
 * Core fetch wrapper with authentication
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = getToken();

  const config = {
    headers: {},
    ...options
  };

  // Add auth header if token exists
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  // Add JSON content type for non-FormData requests
  if (!(config.body instanceof FormData)) {
    config.headers['Content-Type'] = 'application/json';
    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      // Handle 401 - redirect to login
      if (response.status === 401) {
        removeToken();
        localStorage.removeItem('connecthub_user');
        if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
          window.location.href = '/';
        }
      }
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    if (error.message === 'Failed to fetch') {
      throw new Error('Network error. Please check your connection.');
    }
    throw error;
  }
}

/**
 * API shorthand methods
 */
const api = {
  get: (endpoint) => apiRequest(endpoint, { method: 'GET' }),
  post: (endpoint, body) => apiRequest(endpoint, { method: 'POST', body }),
  put: (endpoint, body) => apiRequest(endpoint, { method: 'PUT', body }),
  delete: (endpoint) => apiRequest(endpoint, { method: 'DELETE' }),

  // FormData upload (for images)
  upload: (endpoint, formData, method = 'POST') => {
    return apiRequest(endpoint, { method, body: formData });
  }
};

// ===== Auth API =====
const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, data) => api.post(`/auth/reset-password/${token}`, data)
};

// ===== User API =====
const userAPI = {
  getProfile: (username) => api.get(`/users/${username}`),
  updateProfile: (data) => api.put('/users/profile', data),
  uploadProfilePic: (formData) => api.upload('/users/profile-pic', formData, 'PUT'),
  uploadCoverPhoto: (formData) => api.upload('/users/cover-photo', formData, 'PUT'),
  toggleFollow: (userId) => api.post(`/users/${userId}/follow`),
  getFollowers: (userId) => api.get(`/users/${userId}/followers`),
  getFollowing: (userId) => api.get(`/users/${userId}/following`),
  getSuggested: () => api.get('/users/suggested'),
  search: (query) => api.get(`/users/search?q=${encodeURIComponent(query)}`)
};

// ===== Post API =====
const postAPI = {
  create: (formData) => api.upload('/posts', formData),
  getFeed: (page = 1) => api.get(`/posts/feed?page=${page}&limit=10`),
  getTrending: (page = 1) => api.get(`/posts/trending?page=${page}&limit=10`),
  getUserPosts: (userId, page = 1) => api.get(`/posts/user/${userId}?page=${page}&limit=10`),
  getPost: (id) => api.get(`/posts/${id}`),
  update: (id, data) => api.put(`/posts/${id}`, data),
  delete: (id) => api.delete(`/posts/${id}`),
  toggleLike: (id) => api.post(`/posts/${id}/like`),
  getLikes: (id) => api.get(`/posts/${id}/likes`),
  share: (id) => api.post(`/posts/${id}/share`),
  search: (query, page = 1) => api.get(`/posts/search?q=${encodeURIComponent(query)}&page=${page}`)
};

// ===== Comment API =====
const commentAPI = {
  add: (postId, text) => api.post(`/comments/${postId}`, { text }),
  getAll: (postId, page = 1) => api.get(`/comments/${postId}?page=${page}`),
  update: (id, text) => api.put(`/comments/${id}`, { text }),
  delete: (id) => api.delete(`/comments/${id}`),
  addReply: (commentId, text) => api.post(`/comments/${commentId}/reply`, { text }),
  getReplies: (commentId) => api.get(`/comments/${commentId}/replies`)
};

// ===== Notification API =====
const notificationAPI = {
  getAll: (page = 1) => api.get(`/notifications?page=${page}`),
  markAllRead: () => api.put('/notifications/read-all'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  getUnreadCount: () => api.get('/notifications/unread-count')
};

// ===== Admin API =====
const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (page = 1, search = '') => api.get(`/admin/users?page=${page}&search=${encodeURIComponent(search)}`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  changeRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  getPosts: (page = 1) => api.get(`/admin/posts?page=${page}`),
  deletePost: (id) => api.delete(`/admin/posts/${id}`),
  getComments: (page = 1) => api.get(`/admin/comments?page=${page}`),
  deleteComment: (id) => api.delete(`/admin/comments/${id}`)
};
