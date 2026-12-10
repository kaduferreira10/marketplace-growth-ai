import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Em desenvolvimento, as chamadas a /api vão para o servidor Hono (mesma origem no navegador).
    proxy: { '/api': 'http://localhost:3000' },
  },
});
