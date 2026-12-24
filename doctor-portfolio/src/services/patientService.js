import api from './api';

const data = (res) => res.data.data;

// Empty filter values are dropped so URLs stay clean.
const clean = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null));

export const listPatients = (params) => api.get('/patients', { params: clean(params) }).then(data);
export const listPatientIds = (params) => api.get('/patients', { params: { ...clean(params), idsOnly: 'true' } }).then(data);
export const getPatient = (id) => api.get(`/patients/${id}`).then(data);
export const createPatient = (payload) => api.post('/patients', payload).then((res) => res.data);
export const updatePatient = (id, payload) => api.put(`/patients/${id}`, payload).then((res) => res.data);
export const archivePatient = (id) => api.delete(`/patients/${id}`).then((res) => res.data);
export const restorePatient = (id) => api.patch(`/patients/${id}/restore`).then((res) => res.data);

export const importPatients = (file, { dryRun, onDuplicate, defaultCategory }) => {
  const form = new FormData();
  form.append('file', file);
  return api
    .post('/patients/import', form, {
      params: clean({ dryRun: dryRun ? 'true' : undefined, onDuplicate, defaultCategory }),
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    })
    .then((res) => res.data);
};

export const listCategories = (params) => api.get('/categories', { params }).then(data);
export const createCategory = (payload) => api.post('/categories', payload).then((res) => res.data);
export const updateCategory = (id, payload) => api.put(`/categories/${id}`, payload).then((res) => res.data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`).then((res) => res.data);

export const listFollowUps = (params) => api.get('/follow-ups', { params: clean(params) }).then(data);
export const createFollowUp = (payload) => api.post('/follow-ups', payload).then((res) => res.data);
export const updateFollowUp = (id, payload) => api.put(`/follow-ups/${id}`, payload).then((res) => res.data);

export const getDashboardStats = () => api.get('/dashboard/stats').then(data);
export { clean };
