import api from './api';

// Public appointment enquiry. Handled by POST /api/v1/enquiries on the Express backend.
export const submitEnquiry = (payload) => api.post('/enquiries', payload).then((res) => res.data);

// Staff only.
export const listEnquiries = (params) => api.get('/enquiries', { params }).then((res) => res.data.data);
export const updateEnquiryStatus = (id, status) => api.patch(`/enquiries/${id}`, { status }).then((res) => res.data);
