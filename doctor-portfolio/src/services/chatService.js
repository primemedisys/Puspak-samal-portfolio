import api from './api';
import { clean } from './patientService';

// Conversations with the clinic's AI assistant, through Express → the Python /chat endpoints.
export const listConversations = (params) => api.get('/chat/conversations', { params: clean(params) }).then((res) => res.data.data);
export const getConversation = (id) => api.get(`/chat/conversations/${id}`).then((res) => res.data.data.conversation);
export const startConversation = (payload) => api.post('/chat/conversations', payload, { timeout: 45000 }).then((res) => res.data.data.conversation);
export const sendChatMessage = (id, text) => api.post(`/chat/conversations/${id}/messages`, { text }, { timeout: 60000 }).then((res) => res.data.data);
export const endConversation = (id) => api.post(`/chat/conversations/${id}/end`, {}, { timeout: 60000 }).then((res) => res.data);
export const setAttention = (id, needsAttention) => api.patch(`/chat/conversations/${id}/attention`, { needsAttention }).then((res) => res.data);
