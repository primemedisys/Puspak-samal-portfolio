import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Default code splitting is kept on purpose: manual vendor groups were measured and made the
// total download larger (630 KB vs 447 KB). Inner pages and the whole dashboard are already
// separate lazy-loaded chunks (see App.jsx).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
});
