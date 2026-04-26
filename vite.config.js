import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  plugins: [basicSsl()],
  server: {
    https: false,
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['surpass-agnostic-demystify.ngrok-free.dev', 'undivided-cornhusk-overbite.ngrok-free.dev'],
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
  },
});
