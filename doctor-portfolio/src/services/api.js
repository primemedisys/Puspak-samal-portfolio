import axios from 'axios';

// Every request goes to the Express backend set in VITE_API_URL.
// Pointing the site at a new backend only requires changing that variable.
const baseURL = import.meta.env.VITE_API_URL;

if (!baseURL) {
  console.error('VITE_API_URL is not set. Copy .env.example to .env and set the backend URL.');
}

const api = axios.create({
  baseURL,
  withCredentials: true, // the auth cookie (Phase 3) travels with each request
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// Turn any failure into a readable message so components don't parse axios errors.
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (error?.request && !error.response) return 'Could not reach the server. Please check your connection.';
  return fallback;
};

export default api;
