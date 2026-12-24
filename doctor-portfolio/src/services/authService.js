import api from './api';

// The login token lives in an httpOnly cookie set by Express – JavaScript never sees it.
export const login = ({ identifier, password, role }) =>
  api.post('/auth/login', { identifier, password, role }).then((res) => res.data.data.user);

export const register = (payload) => api.post('/auth/register', payload).then((res) => res.data);

export const forgotPassword = (email) => api.post('/auth/forgot-password', { email }).then((res) => res.data);

export const resetPassword = (payload) => api.post('/auth/reset-password', payload).then((res) => res.data);

export const getMe = () => api.get('/auth/me').then((res) => res.data.data.user);

export const logout = () => api.post('/auth/logout');

export const changePassword = ({ currentPassword, newPassword, confirmPassword }) =>
  api.post('/auth/change-password', { currentPassword, newPassword, confirmPassword }).then((res) => res.data);
