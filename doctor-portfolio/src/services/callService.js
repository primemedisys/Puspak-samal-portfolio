import api from './api';
import { clean } from './patientService';

const data = (res) => res.data.data;

export const getAgentStatus = () => api.get('/calls/agent-status').then(data);
export const listCalls = (params) => api.get('/calls', { params: clean(params) }).then(data);
export const getCall = (id) => api.get(`/calls/${id}`).then(data);
export const syncCall = (id) => api.post(`/calls/${id}/sync`).then((res) => res.data);

/**
 * Forwards patients to the Python AI agent through Express.
 * `requestKey` must be generated once per confirmation dialog so a double click
 * or retry can never queue the same calls twice.
 */
export const createBulkCalls = ({ patientIds, purpose, requestKey }) =>
  api.post('/calls/bulk', { patientIds, purpose, requestKey }, { timeout: 60000 }).then((res) => res.data);
