import api from './api';
import { clean } from './patientService';

// AI knowledge (admin only – the backend returns 403 for receptionists).
export const listKnowledge = (params) => api.get('/ai/knowledge', { params: clean(params) }).then((res) => res.data.data);
export const createKnowledge = (payload) => api.post('/ai/knowledge', payload).then((res) => res.data);
export const updateKnowledge = (id, payload) => api.put(`/ai/knowledge/${id}`, payload).then((res) => res.data);
export const deleteKnowledge = (id, { force } = {}) => api.delete(`/ai/knowledge/${id}`, { params: force ? { force: 'true' } : {} }).then((res) => res.data);
export const syncKnowledgeItem = (id) => api.post(`/ai/knowledge/${id}/sync`, {}, { timeout: 30000 }).then((res) => res.data);
export const syncAllKnowledge = () => api.post('/ai/knowledge/sync', {}, { timeout: 120000 }).then((res) => res.data);

// Python integration status (admin only).
export const getIntegrationStatus = (refresh) => api.get('/integrations/status', { params: refresh ? { refresh: 'true' } : {} }).then((res) => res.data.data);
export const runCallSyncNow = () => api.post('/integrations/sync', {}, { timeout: 120000 }).then((res) => res.data);
