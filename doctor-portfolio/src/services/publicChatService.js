import api from './api';

// Website chat widget → Express → the Python AI assistant. The visitor token stays in memory only.
export const getChatStatus = () => api.get('/public-chat/status').then((r) => r.data.data);
export const startChat = (body) => api.post('/public-chat', body, { timeout: 60000 }).then((r) => r.data.data);
export const sendChatMessage = (id, token, text) =>
  api.post(`/public-chat/${id}/messages`, { text }, { headers: { 'X-Chat-Token': token }, timeout: 60000 }).then((r) => r.data.data);
export const endChat = (id, token) => api.post(`/public-chat/${id}/end`, {}, { headers: { 'X-Chat-Token': token } }).then((r) => r.data);
