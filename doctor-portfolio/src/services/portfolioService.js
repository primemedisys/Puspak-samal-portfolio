import api from './api';

const data = (res) => res.data.data;

// ── Public website content (published items only) ──
export const getPortfolio = () => api.get('/portfolio').then(data);
export const listBlogs = (params) => api.get('/blogs', { params }).then(data);
export const getBlog = (slug) => api.get(`/blogs/${encodeURIComponent(slug)}`).then(data);
export const getEducationCategory = (slug) => api.get(`/education/categories/${encodeURIComponent(slug)}`).then(data);
export const getEducationArticle = (slug) => api.get(`/education/articles/${encodeURIComponent(slug)}`).then(data);
export const getService = (slug) => api.get(`/clinical-services/${encodeURIComponent(slug)}`).then(data);

// ── Doctor dashboard (admin only – the API enforces it) ──
// `path` is the resource path, e.g. "/blogs" or "/education/categories".
export const listManaged = (path, params) => api.get(`${path}/manage`, { params }).then(data);
export const createItem = (path, body) => api.post(path, body).then((res) => res.data);
export const updateItem = (path, id, body) => api.put(`${path}/${id}`, body).then((res) => res.data);
export const deleteItem = (path, id) => api.delete(`${path}/${id}`).then((res) => res.data);

export const getSettings = () => api.get('/portfolio/settings').then(data);
export const updateSettings = (body) => api.put('/portfolio/settings', body).then((res) => res.data);
export const getPortfolioSummary = () => api.get('/portfolio/summary').then(data);

export const getMediaStatus = () => api.get('/media/status').then(data);
export const uploadMedia = (file, expect, onProgress) => {
  const form = new FormData();
  form.append('file', file);
  if (expect) form.append('expect', expect);
  return api
    .post('/media', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 5 * 60 * 1000,
      onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
    })
    .then((res) => res.data.data.media);
};
