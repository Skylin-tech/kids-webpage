import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:3000',
      '/posters': 'http://127.0.0.1:3000',
    },
  },
  preview: {
    allowedHosts: ['lachelle-haematoxylic-televisionally.ngrok-free.dev'],
  },
});
