import api from './api';

// Receptionist account management (admin only – enforced by the backend).
export const listStaff = (params) => api.get('/users', { params }).then((res) => res.data.data);

export const updateStaffStatus = (id, status, reason) =>
  api.patch(`/users/${id}/status`, { status, reason }).then((res) => res.data);
